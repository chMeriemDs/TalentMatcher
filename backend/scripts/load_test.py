#!/usr/bin/env python
"""
Script de test de charge pour TalentMatcher
Simule des requêtes concurrentes pour valider les performances
"""

import concurrent.futures
import requests
import time
import json
from typing import Dict, Tuple
from faker import Faker

fake = Faker('fr_FR')

# Configuration
API_BASE_URL = 'http://localhost:8000'
TOKEN = 'your-auth-token'  # À remplacer par un vrai token
NUM_REQUESTS = 100
NUM_THREADS = 10
TIMEOUT = 5


class LoadTestResults:
    """Conteneur pour les résultats du test de charge"""
    def __init__(self):
        self.successful = 0
        self.failed = 0
        self.times = []
        self.errors = []
    
    def add_success(self, duration: float):
        self.successful += 1
        self.times.append(duration)
    
    def add_failure(self, error: str):
        self.failed += 1
        self.errors.append(error)
    
    def get_summary(self) -> Dict:
        """Retourne un résumé des résultats"""
        if not self.times:
            avg_time = 0
            min_time = 0
            max_time = 0
        else:
            avg_time = sum(self.times) / len(self.times)
            min_time = min(self.times)
            max_time = max(self.times)
        
        return {
            'successful': self.successful,
            'failed': self.failed,
            'total': self.successful + self.failed,
            'success_rate': (self.successful / (self.successful + self.failed) * 100) if (self.successful + self.failed) > 0 else 0,
            'avg_time_ms': avg_time * 1000,
            'min_time_ms': min_time * 1000,
            'max_time_ms': max_time * 1000,
            'requests_per_second': self.successful / sum(self.times) if self.times else 0,
        }


def create_candidate_data() -> Dict:
    """Génère des données de candidat aléatoires"""
    return {
        'name': fake.name(),
        'email': fake.email(),
        'phone': fake.phone_number(),
        'skills': ['Python', 'Django', 'REST API'],
        'experience_years': fake.random_int(1, 15),
        'education': fake.random_element(['Bac', 'License', 'Master']),
        'languages': ['French', 'English'],
    }


def test_candidate_import(session: requests.Session, results: LoadTestResults):
    """Test l'import d'un candidat"""
    headers = {
        'Authorization': f'Bearer {TOKEN}',
        'Content-Type': 'application/json',
    }
    
    data = create_candidate_data()
    
    try:
        start_time = time.time()
        response = session.post(
            f'{API_BASE_URL}/api/candidates/',
            json=data,
            headers=headers,
            timeout=TIMEOUT
        )
        end_time = time.time()
        
        duration = end_time - start_time
        
        if response.status_code in [200, 201]:
            results.add_success(duration)
            return True
        else:
            results.add_failure(f'HTTP {response.status_code}')
            return False
    except Exception as e:
        results.add_failure(str(e))
        return False


def test_candidate_search(session: requests.Session, results: LoadTestResults):
    """Test la recherche de candidats"""
    headers = {
        'Authorization': f'Bearer {TOKEN}',
    }
    
    queries = [
        'Senior Python Developer',
        'Frontend React Expert',
        'Full Stack Developer',
    ]
    
    query = fake.random_element(queries)
    
    try:
        start_time = time.time()
        response = session.get(
            f'{API_BASE_URL}/api/candidates/search/',
            params={'q': query},
            headers=headers,
            timeout=TIMEOUT
        )
        end_time = time.time()
        
        duration = end_time - start_time
        
        if response.status_code == 200:
            results.add_success(duration)
            return True
        else:
            results.add_failure(f'HTTP {response.status_code}')
            return False
    except Exception as e:
        results.add_failure(str(e))
        return False


def run_load_test(
    test_func,
    num_requests: int = NUM_REQUESTS,
    num_threads: int = NUM_THREADS,
    test_name: str = "Test"
) -> Tuple[LoadTestResults, float]:
    """Exécute un test de charge avec concurrence"""
    
    results = LoadTestResults()
    
    print(f"🚀 {test_name}")
    print(f"   Requests: {num_requests}")
    print(f"   Threads: {num_threads}")
    print(f"   Expected duration: ~{max(num_requests // (num_threads * 5), 1)}s")
    
    start_time = time.time()
    
    with requests.Session() as session:
        with concurrent.futures.ThreadPoolExecutor(max_workers=num_threads) as executor:
            futures = [
                executor.submit(test_func, session, results)
                for _ in range(num_requests)
            ]
            
            # Attendre la fin de tous les futures
            for future in concurrent.futures.as_completed(futures):
                try:
                    future.result()
                except Exception as e:
                    results.add_failure(str(e))
    
    total_time = time.time() - start_time
    
    return results, total_time


def print_results(test_name: str, results: LoadTestResults, total_time: float):
    """Affiche les résultats de manière formatée"""
    summary = results.get_summary()
    
    print(f"\n📊 {test_name} Results:")
    print(f"   ✅ Successful: {summary['successful']}")
    print(f"   ❌ Failed: {summary['failed']}")
    print(f"   📈 Success Rate: {summary['success_rate']:.1f}%")
    print(f"   ⏱️  Total Time: {total_time:.2f}s")
    print(f"   📊 Avg Response: {summary['avg_time_ms']:.2f}ms")
    print(f"   ⚡ Min Response: {summary['min_time_ms']:.2f}ms")
    print(f"   🐢 Max Response: {summary['max_time_ms']:.2f}ms")
    print(f"   📡 Req/sec: {summary['requests_per_second']:.2f}")
    
    if results.errors:
        print(f"   ⚠️  Error Examples:")
        for error in results.errors[:3]:
            print(f"      - {error}")


def main():
    """Fonction principale"""
    print("=" * 60)
    print("🧪 TalentMatcher Load Testing")
    print("=" * 60)
    print()
    
    # Vérifier la connexion à l'API
    try:
        response = requests.get(f'{API_BASE_URL}/api/health/', timeout=5)
        if response.status_code != 200:
            print("❌ API not responding correctly")
            return
    except Exception as e:
        print(f"❌ Cannot connect to API: {e}")
        print(f"   Make sure the backend is running at {API_BASE_URL}")
        return
    
    print(f"✅ Connected to API at {API_BASE_URL}\n")
    
    # Test 1: Import de candidats
    results_import, time_import = run_load_test(
        test_candidate_import,
        num_requests=NUM_REQUESTS,
        num_threads=NUM_THREADS,
        test_name="Candidate Import Test"
    )
    print_results("Candidate Import", results_import, time_import)
    
    print("\n" + "-" * 60 + "\n")
    
    # Test 2: Recherche de candidats
    results_search, time_search = run_load_test(
        test_candidate_search,
        num_requests=NUM_REQUESTS // 2,  # Moins de requests
        num_threads=NUM_THREADS,
        test_name="Candidate Search Test"
    )
    print_results("Candidate Search", results_search, time_search)
    
    # Résumé global
    print("\n" + "=" * 60)
    print("📋 Global Summary")
    print("=" * 60)
    
    total_requests = results_import.successful + results_search.successful
    total_failed = results_import.failed + results_search.failed
    total_time = time_import + time_search
    
    print(f"Total Requests: {total_requests + total_failed}")
    print(f"Successful: {total_requests}")
    print(f"Failed: {total_failed}")
    print(f"Success Rate: {(total_requests / (total_requests + total_failed) * 100):.1f}%")
    print(f"Total Duration: {total_time:.2f}s")
    
    # Critères de succès
    print("\n✅ Success Criteria:")
    
    import_rate = results_import.get_summary()['success_rate']
    if import_rate >= 95:
        print(f"   ✅ Import Success Rate: {import_rate:.1f}% (>= 95%)")
    else:
        print(f"   ❌ Import Success Rate: {import_rate:.1f}% (expected >= 95%)")
    
    search_rate = results_search.get_summary()['success_rate']
    if search_rate >= 95:
        print(f"   ✅ Search Success Rate: {search_rate:.1f}% (>= 95%)")
    else:
        print(f"   ❌ Search Success Rate: {search_rate:.1f}% (expected >= 95%)")
    
    avg_import = results_import.get_summary()['avg_time_ms']
    if avg_import < 500:
        print(f"   ✅ Avg Import Time: {avg_import:.2f}ms (< 500ms)")
    else:
        print(f"   ❌ Avg Import Time: {avg_import:.2f}ms (expected < 500ms)")
    
    avg_search = results_search.get_summary()['avg_time_ms']
    if avg_search < 1000:
        print(f"   ✅ Avg Search Time: {avg_search:.2f}ms (< 1000ms)")
    else:
        print(f"   ❌ Avg Search Time: {avg_search:.2f}ms (expected < 1000ms)")


if __name__ == '__main__':
    main()
