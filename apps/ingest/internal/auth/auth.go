package auth

import (
	"context"
	"sync"
	"time"

	"github.com/sahilsaha7773/echodom/apps/ingest/internal/project"
)

const cacheTTL = 30 * time.Second

type cachedProject struct {
	project   *project.Project
	expiresAt time.Time
}

type Service struct {
	projects *project.Store
	mu       sync.RWMutex
	cache    map[string]cachedProject
}

func NewService(projects *project.Store) *Service {
	return &Service{
		projects: projects,
		cache:    make(map[string]cachedProject),
	}
}

func (s *Service) GetProject(ctx context.Context, projectID string) (*project.Project, error) {
	s.mu.RLock()
	if cached, ok := s.cache[projectID]; ok && time.Now().Before(cached.expiresAt) {
		s.mu.RUnlock()
		return cached.project, nil
	}
	s.mu.RUnlock()

	p, err := s.projects.GetByID(ctx, projectID)
	if err != nil {
		return nil, err
	}

	s.mu.Lock()
	s.cache[projectID] = cachedProject{
		project:   p,
		expiresAt: time.Now().Add(cacheTTL),
	}
	s.mu.Unlock()

	return p, nil
}

// CheckOrigin returns true if the origin is permitted for this project.
// An empty allowed_origins list means all origins are accepted.
func CheckOrigin(p *project.Project, origin string) bool {
	if len(p.AllowedOrigins) == 0 {
		return true
	}
	for _, allowed := range p.AllowedOrigins {
		if allowed == "*" || allowed == origin {
			return true
		}
	}
	return false
}
