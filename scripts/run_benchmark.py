import requests
import time

URL = "http://localhost:3000/assets/1"
HEADERS = {"x-origin-secret": "my-super-secret-123"}
TOTAL_REQUESTS = 100

def run_benchmark():
    hits = 0
    misses = 0
    start_time = time.time()

    print(f"🚀 Benchmarking {TOTAL_REQUESTS} requests...")

    for i in range(TOTAL_REQUESTS):
        resp = requests.head(URL, headers=HEADERS)
        cache_status = resp.headers.get('X-Cache')
        
        if cache_status == 'HIT':
            hits += 1
        else:
            misses += 1

    duration = time.time() - start_time
    hit_ratio = (hits / TOTAL_REQUESTS) * 100

    print(f"\n--- Performance Summary ---")
    print(f"Total Requests: {TOTAL_REQUESTS}")
    print(f"Cache HITs:     {hits}")
    print(f"Cache MISSes:   {misses}")
    print(f"Hit Ratio:      {hit_ratio:.2f}%")
    print(f"Avg Latency:    {(duration/TOTAL_REQUESTS)*1000:.2f}ms")

if __name__ == "__main__":
    run_benchmark()