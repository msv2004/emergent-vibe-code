#!/usr/bin/env python3
"""
Test active voting functionality with current time election
"""

import requests
import json
from datetime import datetime, timezone, timedelta
import uuid

BASE_URL = "https://voteledger.preview.emergentagent.com/api"
HEADERS = {"Content-Type": "application/json"}

def test_active_voting():
    print("🗳️  Testing Active Voting Flow")
    
    # 1. Login as admin
    admin_creds = {"username": "admin", "password": "admin123"}
    response = requests.post(f"{BASE_URL}/login", json=admin_creds, headers=HEADERS)
    if response.status_code != 200:
        print("❌ Admin login failed")
        return
    
    admin_token = response.json()["access_token"]
    admin_headers = HEADERS.copy()
    admin_headers["Authorization"] = f"Bearer {admin_token}"
    
    # 2. Create an active election (starts now, ends in 1 hour)
    start_time = datetime.now(timezone.utc)
    end_time = start_time + timedelta(hours=1)
    
    election_data = {
        "title": f"Active Test Election {uuid.uuid4().hex[:8]}",
        "description": "An active election for testing voting",
        "candidates": [
            {
                "id": str(uuid.uuid4()),
                "name": "Alice Johnson",
                "party": "Progressive Party",
                "description": "Innovation leader"
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Bob Smith", 
                "party": "Conservative Alliance",
                "description": "Traditional values"
            }
        ],
        "start_time": start_time.isoformat(),
        "end_time": end_time.isoformat()
    }
    
    response = requests.post(f"{BASE_URL}/elections", json=election_data, headers=admin_headers)
    if response.status_code != 200:
        print(f"❌ Election creation failed: {response.text}")
        return
    
    election_id = response.json()["id"]
    candidate_id = election_data["candidates"][0]["id"]
    print(f"✅ Created active election: {election_id}")
    
    # 3. Register a new user
    test_user = {
        "username": f"voter_{uuid.uuid4().hex[:8]}",
        "email": f"voter_{uuid.uuid4().hex[:8]}@example.com",
        "password": "password123"
    }
    
    response = requests.post(f"{BASE_URL}/register", json=test_user, headers=HEADERS)
    if response.status_code != 200:
        print(f"❌ User registration failed: {response.text}")
        return
    
    user_token = response.json()["access_token"]
    user_headers = HEADERS.copy()
    user_headers["Authorization"] = f"Bearer {user_token}"
    print(f"✅ Registered user: {test_user['username']}")
    
    # 4. Cast a vote
    vote_data = {
        "election_id": election_id,
        "candidate_id": candidate_id
    }
    
    response = requests.post(f"{BASE_URL}/vote", json=vote_data, headers=user_headers)
    if response.status_code == 200:
        vote_result = response.json()
        vote_id = vote_result["vote_id"]
        block_hash = vote_result["block_hash"]
        print(f"✅ Vote cast successfully! Vote ID: {vote_id}")
        print(f"✅ Block hash: {block_hash}")
        
        # 5. Test blockchain viewing
        response = requests.get(f"{BASE_URL}/blockchain", headers=HEADERS)
        if response.status_code == 200:
            blockchain = response.json()
            print(f"✅ Blockchain retrieved: {blockchain['length']} blocks")
        else:
            print(f"❌ Blockchain viewing failed: {response.status_code}")
        
        # 6. Test vote verification
        response = requests.get(f"{BASE_URL}/verify/{vote_id}", headers=HEADERS)
        if response.status_code == 200:
            verification = response.json()
            print(f"✅ Vote verification: Valid={verification['is_valid']}")
        else:
            print(f"❌ Vote verification failed: {response.status_code}")
        
        # 7. Test election results
        response = requests.get(f"{BASE_URL}/elections/{election_id}/results", headers=HEADERS)
        if response.status_code == 200:
            results = response.json()
            print(f"✅ Election results: {results['total_votes']} votes")
        else:
            print(f"❌ Election results failed: {response.status_code}")
            
        # 8. Test duplicate voting prevention
        response = requests.post(f"{BASE_URL}/vote", json=vote_data, headers=user_headers)
        if response.status_code == 400:
            print("✅ Duplicate voting correctly prevented")
        else:
            print(f"❌ Duplicate voting not prevented: {response.status_code}")
            
    else:
        print(f"❌ Vote casting failed: {response.status_code} - {response.text}")

if __name__ == "__main__":
    test_active_voting()