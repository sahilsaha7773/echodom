package project

import (
	"context"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Store struct {
	pool *pgxpool.Pool
}

func NewStore(pool *pgxpool.Pool) *Store {
	return &Store{pool: pool}
}

func (s *Store) GetByID(ctx context.Context, id string) (*Project, error) {
	var p Project
	err := s.pool.QueryRow(ctx,
		"SELECT id, name, allowed_origins FROM projects WHERE id = $1", id,
	).Scan(&p.ID, &p.Name, &p.AllowedOrigins)
	if err != nil {
		return nil, err
	}
	return &p, nil
}

const maxPageSize = 100

func (s *Store) List(ctx context.Context, limit, offset int) ([]Project, error) {
	if limit <= 0 || limit > maxPageSize {
		limit = maxPageSize
	}
	if offset < 0 {
		offset = 0
	}

	rows, err := s.pool.Query(ctx,
		"SELECT id, name, allowed_origins FROM projects ORDER BY name LIMIT $1 OFFSET $2",
		limit, offset,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var projects []Project
	for rows.Next() {
		var p Project
		if err := rows.Scan(&p.ID, &p.Name, &p.AllowedOrigins); err != nil {
			return nil, err
		}
		projects = append(projects, p)
	}
	return projects, rows.Err()
}

// Create inserts a new project. When allowedOrigins is empty, it defaults to ["*"] for local development.
func (s *Store) Create(ctx context.Context, name string, allowedOrigins []string) (*Project, error) {
	if len(allowedOrigins) == 0 {
		allowedOrigins = []string{"*"}
	}
	id := uuid.New().String()
	_, err := s.pool.Exec(ctx,
		`INSERT INTO projects (id, name, allowed_origins) VALUES ($1, $2, $3)`,
		id, name, allowedOrigins,
	)
	if err != nil {
		return nil, err
	}
	return &Project{ID: id, Name: name, AllowedOrigins: allowedOrigins}, nil
}
