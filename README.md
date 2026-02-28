# 🚀 High-Performance Content Delivery API

A production-grade asset management system designed for maximum efficiency and scalability. This API leverages **Edge Caching**, **Immutable Versioning**, and **Origin Shielding** to deliver sub-10ms response times for frequently accessed assets.

---

## 🏗️ Architecture & Technology Stack

The system is architected as a decoupled, containerized stack to ensure high availability and performance.

* **API Gateway**: Built with **Node.js** and **Fastify** for ultra-low overhead.
* **Edge Cache**: **Redis** provides an in-memory metadata layer to eliminate database bottlenecks.
* **Metadata Storage**: **PostgreSQL** (managed via **Knex.js**) handles relational integrity for asset versions and secure tokens.
* **Object Storage**: **MinIO** (S3-compatible) stores the physical binary data.
* **Origin Shield**: Custom middleware protects the server from unauthorized direct access.

[Image of a sequence diagram showing a content delivery network (CDN) edge cache handling a request, illustrating a cache miss followed by a cache hit]

---

## ⚡ Key Features

### 1. Edge Caching Strategy
Metadata is retrieved from Redis in `<1ms`. The system is designed to achieve a **95% Cache Hit Ratio** under production loads.

### 2. Browser & CDN Optimization
* **Strong ETags**: SHA-256 hashes are generated on upload to support **Conditional GETs**.
* **304 Not Modified**: Reduces bandwidth usage by preventing redundant data transfers.
* **Granular Cache-Control**:
    * *Public Assets*: `public, max-age=60`
    * *Private Assets*: `private, no-store, no-cache`

[Image of an ETag-based HTTP 304 Not Modified response cycle between a client and a server]

### 3. Immutable Versioning
The `AssetVersion` model ensures that historical file versions are preserved and can be served through immutable URLs, perfect for CDN distribution.

### 4. Secure Private Access
Uses cryptographically secure, short-lived tokens via the `access_tokens` table for temporary authorized access to sensitive files.

---

## 🚀 Quick Start

### 1. Launch the Stack
```bash
docker-compose up --build -d

2. Upload a File
Bash
curl -X POST http://localhost:3000/assets/upload \
  -H "x-origin-secret: my-super-secret-123" \
  -F "file=@your-asset.jpg"
3. Verify the Edge Cache (HIT/MISS)
Bash
# First request (MISS - Fetches from DB)
curl -I http://localhost:3000/assets/1 -H "x-origin-secret: my-super-secret-123"

# Second request (HIT - Fetches from Redis)
curl -I http://localhost:3000/assets/1 -H "x-origin-secret: my-super-secret-123"
4. Validate Conditional Requests (304)
Bash
curl -I http://localhost:3000/assets/1 \
  -H "x-origin-secret: my-super-secret-123" \
  -H 'If-None-Match: "your-sha256-etag-here"'
🧪 Testing & Performance
Automated Benchmarking
Run the provided Python script to generate a cache performance report:

Bash
python scripts/run_benchmark.py
Results are documented in docs/PERFORMANCE.md.

Comprehensive Test Suite
Execute the Jest/Supertest suite to verify security and caching logic:

Bash
npm test