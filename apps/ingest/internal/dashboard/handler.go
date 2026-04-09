package dashboard

import (
	"encoding/json"
	"strconv"
	"strings"

	"github.com/gofiber/fiber/v3"
	"github.com/sahilsaha7773/echodom/apps/ingest/internal/event"
	"github.com/sahilsaha7773/echodom/apps/ingest/internal/project"
	"github.com/sahilsaha7773/echodom/apps/ingest/internal/session"
)

type Handler struct {
	projects *project.Store
	sessions *session.Store
	events   *event.Store
	apiKey   string
}

func NewHandler(ps *project.Store, ss *session.Store, es *event.Store, apiKey string) *Handler {
	return &Handler{projects: ps, sessions: ss, events: es, apiKey: apiKey}
}

// AuthMiddleware rejects requests without a valid Bearer token.
func (h *Handler) AuthMiddleware(c fiber.Ctx) error {
	if h.apiKey == "" {
		return c.Next()
	}

	token := c.Get("Authorization")
	if len(token) > 7 && token[:7] == "Bearer " {
		token = token[7:]
	}
	if token != h.apiKey {
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"error": "invalid api key"})
	}
	return c.Next()
}

func (h *Handler) ListProjects(c fiber.Ctx) error {
	limit, offset := pagination(c)
	projects, err := h.projects.List(c.Context(), limit, offset)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "failed to list projects"})
	}
	if projects == nil {
		projects = []project.Project{}
	}

	type projectJSON struct {
		ID             string   `json:"id"`
		Name           string   `json:"name"`
		AllowedOrigins []string `json:"allowed_origins"`
	}
	out := make([]projectJSON, len(projects))
	for i, p := range projects {
		origins := p.AllowedOrigins
		if origins == nil {
			origins = []string{}
		}
		out[i] = projectJSON{ID: p.ID, Name: p.Name, AllowedOrigins: origins}
	}
	return c.JSON(fiber.Map{"data": out})
}

type createProjectBody struct {
	Name            string   `json:"name"`
	AllowedOrigins  []string `json:"allowed_origins"`
}

func (h *Handler) CreateProject(c fiber.Ctx) error {
	var body createProjectBody
	if err := c.Bind().JSON(&body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid json body"})
	}
	name := strings.TrimSpace(body.Name)
	if name == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "name is required"})
	}
	if len(name) > 200 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "name must be at most 200 characters"})
	}
	origins := body.AllowedOrigins
	for i := range origins {
		origins[i] = strings.TrimSpace(origins[i])
	}
	var filtered []string
	for _, o := range origins {
		if o != "" {
			filtered = append(filtered, o)
		}
	}
	origins = filtered

	p, err := h.projects.Create(c.Context(), name, origins)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "failed to create project"})
	}
	type projectJSON struct {
		ID             string   `json:"id"`
		Name           string   `json:"name"`
		AllowedOrigins []string `json:"allowed_origins"`
	}
	ao := p.AllowedOrigins
	if ao == nil {
		ao = []string{}
	}
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{
		"data": projectJSON{ID: p.ID, Name: p.Name, AllowedOrigins: ao},
	})
}

func (h *Handler) ListSessions(c fiber.Ctx) error {
	projectID := c.Params("projectId")
	if projectID == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "projectId is required"})
	}
	limit, offset := pagination(c)
	sessions, err := h.sessions.ListByProject(c.Context(), projectID, limit, offset)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "failed to list sessions"})
	}
	if sessions == nil {
		sessions = []session.Session{}
	}
	return c.JSON(fiber.Map{"data": sessions})
}

func (h *Handler) ListEvents(c fiber.Ctx) error {
	sessionID := c.Params("sessionId")
	if sessionID == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "sessionId is required"})
	}
	limit, offset := pagination(c)
	events, err := h.events.ListBySession(c.Context(), sessionID, limit, offset)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "failed to list events"})
	}
	if events == nil {
		events = []event.FlatEvent{}
	}

	type eventJSON struct {
		EventID   string          `json:"event_id"`
		Timestamp int64           `json:"timestamp"`
		EventType string          `json:"event_type"`
		Payload   json.RawMessage `json:"payload"`
	}
	out := make([]eventJSON, len(events))
	for i, e := range events {
		out[i] = eventJSON{
			EventID:   e.EventID,
			Timestamp: e.Timestamp,
			EventType: e.EventType,
			Payload:   e.Payload,
		}
	}
	return c.JSON(fiber.Map{"data": out})
}

func pagination(c fiber.Ctx) (limit, offset int) {
	limit, _ = strconv.Atoi(c.Query("limit"))
	offset, _ = strconv.Atoi(c.Query("offset"))
	return limit, offset
}
