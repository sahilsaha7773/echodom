# High-Level Design (HLD): Telemetry Ingestion Server

## 1 System Overview

This document outlines the architecture for the Ingestion Server of the Session Replay & RUM pipeline. The server acts as a high-throughput, write-optimized ingestion layer. It is responsible for receiving batched JSON payloads from the client SDK, authenticating the origin, and efficiently persisting the massive volume of telemetry data into PostgreSQL for downstream querying by the dashboard player.

## 2 Core Objectives & Non-Functional Requirements

- **High Write Throughput:** The system must handle sudden bursts of concurrent connections and massive payload submissions (DOM snapshots) without dropping data.  
- **Low Latency Acknowledgement:** The API must acknowledge receipt of data to the client SDK in under 50ms, offloading the actual database parsing and insertion to background workers.  
- **Storage Efficiency:** Telemetry data is voluminous. The database schema must leverage JSONB compression and table partitioning.  
- **Idempotency:** The system must gracefully handle duplicate payload submissions caused by client-side network retries (e.g., a `sendBeacon` firing multiple times on tab close).

## 3 Architecture Subsystems

### 3.1. The Edge API (Transport Layer)

- **Framework:** Built for raw connection performance (e.g., Go with Fiber/Gin, or NestJS with Fastify).  
- **Endpoint:** Exposes a primary `POST /v1/ingest` route.  
- **Authentication & Rate Limiting:** Validates the `projectId` and CORS origin headers to prevent malicious data injection, while applying rate limits per project ID.

### 3.2. The Async Worker Pool (Processing Layer)

To achieve sub-50ms response times, the API does not block while writing to the database.

1. **Buffer:** Incoming validated payloads are pushed to an internal memory channel (or a lightweight local broker).
2. **Batch Insertion:** Background workers consume from this channel, grouping multiple events into bulk `INSERT` statements to minimize database transaction overhead and connection pooling exhaustion.

## 4 Database Schema (PostgreSQL)

### 4.1. `projects` Table

Stores configuration and authorization keys.

- `id` (UUID, Primary Key)  
- `name` (VARCHAR)  
- `allowed_origins` (TEXT)

### 4.2. `sessions` Table

Tracks the lifecycle and metadata of a user's visit.

- `id` (UUID, Primary Key)  
- `project_id` (UUID, Foreign Key)  
- `browser_info` (JSONB)  e.g., User-Agent, OS, Viewport size.  
- `created_at` (TIMESTAMPTZ)  
- `updated_at` (TIMESTAMPTZ)  Updated when the last event for a session arrives.

### 4.3. `events` Table (The Heavy Lifter)

This table stores the actual `rrweb` mutations and RUM telemetry.

- `event_id` (UUID, Primary Key)  
- `session_id` (UUID, Foreign Key, Indexed)  
- `timestamp` (BIGINT, Indexed for chronological playback)  
- `event_type` (VARCHAR)  e.g., 'DOMMUTATION', 'CONSOLEERROR', 'WEBVITAL'  
- `payload` (JSONB)  The raw serialized data.

### 4.4 SDE 2 Database Optimization: Partitioning

Because the `events` table will grow exponentially, it must be **range-partitioned** by `timestamp` (e.g., daily or weekly partitions).

- **Why:** This ensures that querying recent sessions remains blazingly fast. More importantly, purging old data (e.g., enforcing a 30-day data retention policy) becomes a simple, instant `DROP TABLE` operation on the oldest partition, rather than a massive, lock-inducing `DELETE` query across millions of rows.

## 5 Failure Modes & Mitigations

- **Database Overload:** If Postgres connection limits are reached, the worker pool implements exponential backoff. The edge API will begin returning `HTTP 429 Too Many Requests`, explicitly instructing the client SDK to hold its buffer and retry later.  
- **Malformed Payloads:** Invalid JSON is immediately dropped and logged to a dead-letter metric, returning `HTTP 400` to prevent poisoning the background processing queue. 

