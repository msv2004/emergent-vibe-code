#!/usr/bin/env python3
"""
Comprehensive Backend Testing for Blockchain Voting System
Tests all API endpoints and blockchain functionality
"""

import requests
import json
from datetime import datetime, timezone, timedelta
import uuid
import time

# Configuration
BASE_URL = "https://voteledger.preview.emergentagent.com/api"
HEADERS = {"Content-Type": "application/json"}

class VotingSystemTester:
    def __init__(self):
        self.base_url = BASE_URL
        self.headers = HEADERS.copy()
        self.admin_token = None
        self.user_token = None
        self.test_election_id = None
        self.test_vote_id = None
        self.test_results = {
            "authentication": {"passed": 0, "failed": 0, "details": []},
            "election_management": {"passed": 0, "failed": 0, "details": []},
            "voting_system": {"passed": 0, "failed": 0, "details": []},
            "blockchain": {"passed": 0, "failed": 0, "details": []},
            "verification": {"passed": 0, "failed": 0, "details": []}
        }

    def log_result(self, category, test_name, passed, details=""):
        """Log test result"""
        if passed:
            self.test_results[category]["passed"] += 1
            status = "✅ PASS"
        else:
            self.test_results[category]["failed"] += 1
            status = "❌ FAIL"
        
        self.test_results[category]["details"].append(f"{status}: {test_name} - {details}")
        print(f"{status}: {test_name} - {details}")

    def test_user_registration(self):
        """Test user registration functionality"""
        print("\n=== Testing User Registration ===")
        
        # Test successful registration
        test_user = {
            "username": f"testvoter_{uuid.uuid4().hex[:8]}",
            "email": f"voter_{uuid.uuid4().hex[:8]}@example.com",
            "password": "securepass123"
        }
        
        try:
            response = requests.post(f"{self.base_url}/register", json=test_user, headers=self.headers)
            if response.status_code == 200:
                data = response.json()
                if "access_token" in data and "user" in data:
                    self.user_token = data["access_token"]
                    self.log_result("authentication", "User Registration", True, f"User {test_user['username']} registered successfully")
                else:
                    self.log_result("authentication", "User Registration", False, "Missing token or user data in response")
            else:
                self.log_result("authentication", "User Registration", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("authentication", "User Registration", False, f"Exception: {str(e)}")

        # Test duplicate registration
        try:
            response = requests.post(f"{self.base_url}/register", json=test_user, headers=self.headers)
            if response.status_code == 400:
                self.log_result("authentication", "Duplicate Registration Prevention", True, "Correctly rejected duplicate user")
            else:
                self.log_result("authentication", "Duplicate Registration Prevention", False, f"Should have rejected duplicate, got: {response.status_code}")
        except Exception as e:
            self.log_result("authentication", "Duplicate Registration Prevention", False, f"Exception: {str(e)}")

    def test_admin_login(self):
        """Test admin login functionality"""
        print("\n=== Testing Admin Login ===")
        
        admin_creds = {
            "username": "admin",
            "password": "admin123"
        }
        
        try:
            response = requests.post(f"{self.base_url}/login", json=admin_creds, headers=self.headers)
            if response.status_code == 200:
                data = response.json()
                if "access_token" in data and data.get("user", {}).get("is_admin"):
                    self.admin_token = data["access_token"]
                    self.log_result("authentication", "Admin Login", True, "Admin logged in successfully")
                else:
                    self.log_result("authentication", "Admin Login", False, "Admin login failed - missing token or admin flag")
            else:
                self.log_result("authentication", "Admin Login", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("authentication", "Admin Login", False, f"Exception: {str(e)}")

    def test_user_login(self):
        """Test user login with invalid credentials"""
        print("\n=== Testing User Login ===")
        
        # Test invalid login
        invalid_creds = {
            "username": "nonexistent",
            "password": "wrongpass"
        }
        
        try:
            response = requests.post(f"{self.base_url}/login", json=invalid_creds, headers=self.headers)
            if response.status_code == 401:
                self.log_result("authentication", "Invalid Login Rejection", True, "Correctly rejected invalid credentials")
            else:
                self.log_result("authentication", "Invalid Login Rejection", False, f"Should have rejected invalid login, got: {response.status_code}")
        except Exception as e:
            self.log_result("authentication", "Invalid Login Rejection", False, f"Exception: {str(e)}")

    def test_jwt_token_validation(self):
        """Test JWT token validation"""
        print("\n=== Testing JWT Token Validation ===")
        
        if not self.user_token:
            self.log_result("authentication", "JWT Token Validation", False, "No user token available for testing")
            return
        
        # Test with valid token
        auth_headers = self.headers.copy()
        auth_headers["Authorization"] = f"Bearer {self.user_token}"
        
        try:
            response = requests.get(f"{self.base_url}/user/votes", headers=auth_headers)
            if response.status_code == 200:
                self.log_result("authentication", "Valid JWT Token", True, "Token accepted for protected endpoint")
            else:
                self.log_result("authentication", "Valid JWT Token", False, f"Valid token rejected: {response.status_code}")
        except Exception as e:
            self.log_result("authentication", "Valid JWT Token", False, f"Exception: {str(e)}")

        # Test with invalid token
        invalid_headers = self.headers.copy()
        invalid_headers["Authorization"] = "Bearer invalid_token_here"
        
        try:
            response = requests.get(f"{self.base_url}/user/votes", headers=invalid_headers)
            if response.status_code == 401:
                self.log_result("authentication", "Invalid JWT Token Rejection", True, "Invalid token correctly rejected")
            else:
                self.log_result("authentication", "Invalid JWT Token Rejection", False, f"Should reject invalid token, got: {response.status_code}")
        except Exception as e:
            self.log_result("authentication", "Invalid JWT Token Rejection", False, f"Exception: {str(e)}")

    def test_election_creation(self):
        """Test election creation (admin only)"""
        print("\n=== Testing Election Creation ===")
        
        if not self.admin_token:
            self.log_result("election_management", "Election Creation", False, "No admin token available")
            return
        
        # Create test election
        start_time = datetime.now(timezone.utc) + timedelta(minutes=1)
        end_time = start_time + timedelta(hours=24)
        
        election_data = {
            "title": f"Test Election {uuid.uuid4().hex[:8]}",
            "description": "A test election for blockchain voting system",
            "candidates": [
                {
                    "id": str(uuid.uuid4()),
                    "name": "Alice Johnson",
                    "party": "Progressive Party",
                    "description": "Experienced leader focused on innovation"
                },
                {
                    "id": str(uuid.uuid4()),
                    "name": "Bob Smith",
                    "party": "Conservative Alliance",
                    "description": "Traditional values and fiscal responsibility"
                },
                {
                    "id": str(uuid.uuid4()),
                    "name": "Carol Davis",
                    "party": "Green Movement",
                    "description": "Environmental sustainability advocate"
                }
            ],
            "start_time": start_time.isoformat(),
            "end_time": end_time.isoformat()
        }
        
        admin_headers = self.headers.copy()
        admin_headers["Authorization"] = f"Bearer {self.admin_token}"
        
        try:
            response = requests.post(f"{self.base_url}/elections", json=election_data, headers=admin_headers)
            if response.status_code == 200:
                data = response.json()
                if "id" in data:
                    self.test_election_id = data["id"]
                    self.log_result("election_management", "Election Creation", True, f"Election created with ID: {self.test_election_id}")
                else:
                    self.log_result("election_management", "Election Creation", False, "Election created but no ID returned")
            else:
                self.log_result("election_management", "Election Creation", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("election_management", "Election Creation", False, f"Exception: {str(e)}")

        # Test non-admin election creation
        if self.user_token:
            user_headers = self.headers.copy()
            user_headers["Authorization"] = f"Bearer {self.user_token}"
            
            try:
                response = requests.post(f"{self.base_url}/elections", json=election_data, headers=user_headers)
                if response.status_code == 403:
                    self.log_result("election_management", "Non-Admin Election Creation Block", True, "Non-admin correctly blocked from creating elections")
                else:
                    self.log_result("election_management", "Non-Admin Election Creation Block", False, f"Should block non-admin, got: {response.status_code}")
            except Exception as e:
                self.log_result("election_management", "Non-Admin Election Creation Block", False, f"Exception: {str(e)}")

    def test_election_listing(self):
        """Test election listing"""
        print("\n=== Testing Election Listing ===")
        
        try:
            response = requests.get(f"{self.base_url}/elections", headers=self.headers)
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_result("election_management", "Election Listing", True, f"Retrieved {len(data)} elections")
                else:
                    self.log_result("election_management", "Election Listing", False, "Response is not a list")
            else:
                self.log_result("election_management", "Election Listing", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("election_management", "Election Listing", False, f"Exception: {str(e)}")

    def test_election_details(self):
        """Test getting specific election details"""
        print("\n=== Testing Election Details ===")
        
        if not self.test_election_id:
            self.log_result("election_management", "Election Details", False, "No test election ID available")
            return
        
        try:
            response = requests.get(f"{self.base_url}/elections/{self.test_election_id}", headers=self.headers)
            if response.status_code == 200:
                data = response.json()
                if "id" in data and "title" in data and "candidates" in data:
                    self.log_result("election_management", "Election Details", True, f"Retrieved election details for {data['title']}")
                else:
                    self.log_result("election_management", "Election Details", False, "Missing required fields in election details")
            else:
                self.log_result("election_management", "Election Details", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("election_management", "Election Details", False, f"Exception: {str(e)}")

        # Test non-existent election
        try:
            fake_id = str(uuid.uuid4())
            response = requests.get(f"{self.base_url}/elections/{fake_id}", headers=self.headers)
            if response.status_code == 404:
                self.log_result("election_management", "Non-existent Election Handling", True, "Correctly returned 404 for non-existent election")
            else:
                self.log_result("election_management", "Non-existent Election Handling", False, f"Should return 404, got: {response.status_code}")
        except Exception as e:
            self.log_result("election_management", "Non-existent Election Handling", False, f"Exception: {str(e)}")

    def test_voting_system(self):
        """Test the voting system"""
        print("\n=== Testing Voting System ===")
        
        if not self.user_token or not self.test_election_id:
            self.log_result("voting_system", "Vote Casting", False, "Missing user token or election ID")
            return

        # First get election details to get candidate IDs
        try:
            response = requests.get(f"{self.base_url}/elections/{self.test_election_id}", headers=self.headers)
            if response.status_code != 200:
                self.log_result("voting_system", "Vote Casting Setup", False, "Could not retrieve election for voting test")
                return
            
            election_data = response.json()
            candidates = election_data.get("candidates", [])
            if not candidates:
                self.log_result("voting_system", "Vote Casting Setup", False, "No candidates found in election")
                return
            
            candidate_id = candidates[0]["id"]
            
        except Exception as e:
            self.log_result("voting_system", "Vote Casting Setup", False, f"Exception getting election: {str(e)}")
            return

        # Test voting (this might fail due to timing - election starts in future)
        vote_data = {
            "election_id": self.test_election_id,
            "candidate_id": candidate_id
        }
        
        user_headers = self.headers.copy()
        user_headers["Authorization"] = f"Bearer {self.user_token}"
        
        try:
            response = requests.post(f"{self.base_url}/vote", json=vote_data, headers=user_headers)
            if response.status_code == 200:
                data = response.json()
                if "vote_id" in data and "block_hash" in data:
                    self.test_vote_id = data["vote_id"]
                    self.log_result("voting_system", "Vote Casting", True, f"Vote cast successfully, ID: {self.test_vote_id}")
                else:
                    self.log_result("voting_system", "Vote Casting", False, "Vote response missing required fields")
            elif response.status_code == 400:
                # Check if it's a timing issue
                error_msg = response.json().get("detail", "")
                if "not active" in error_msg:
                    self.log_result("voting_system", "Election Timing Validation", True, "Correctly blocked vote outside election period")
                elif "already voted" in error_msg:
                    self.log_result("voting_system", "Duplicate Vote Prevention", True, "Correctly prevented duplicate voting")
                else:
                    self.log_result("voting_system", "Vote Casting", False, f"Vote failed: {error_msg}")
            else:
                self.log_result("voting_system", "Vote Casting", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("voting_system", "Vote Casting", False, f"Exception: {str(e)}")

        # Test voting with invalid candidate
        invalid_vote_data = {
            "election_id": self.test_election_id,
            "candidate_id": str(uuid.uuid4())
        }
        
        try:
            response = requests.post(f"{self.base_url}/vote", json=invalid_vote_data, headers=user_headers)
            if response.status_code == 400:
                self.log_result("voting_system", "Invalid Candidate Rejection", True, "Correctly rejected invalid candidate")
            else:
                self.log_result("voting_system", "Invalid Candidate Rejection", False, f"Should reject invalid candidate, got: {response.status_code}")
        except Exception as e:
            self.log_result("voting_system", "Invalid Candidate Rejection", False, f"Exception: {str(e)}")

    def test_blockchain_functionality(self):
        """Test blockchain functionality"""
        print("\n=== Testing Blockchain Functionality ===")
        
        # Test blockchain viewing
        try:
            response = requests.get(f"{self.base_url}/blockchain", headers=self.headers)
            if response.status_code == 200:
                data = response.json()
                if "chain" in data and "length" in data:
                    chain_length = data["length"]
                    self.log_result("blockchain", "Blockchain Viewing", True, f"Blockchain retrieved with {chain_length} blocks")
                    
                    # Verify genesis block exists
                    if chain_length > 0:
                        genesis_block = data["chain"][0]
                        if genesis_block.get("index") == 0:
                            self.log_result("blockchain", "Genesis Block Verification", True, "Genesis block found at index 0")
                        else:
                            self.log_result("blockchain", "Genesis Block Verification", False, "Genesis block not at index 0")
                    else:
                        self.log_result("blockchain", "Genesis Block Verification", False, "No blocks in blockchain")
                else:
                    self.log_result("blockchain", "Blockchain Viewing", False, "Missing chain or length in response")
            else:
                self.log_result("blockchain", "Blockchain Viewing", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("blockchain", "Blockchain Viewing", False, f"Exception: {str(e)}")

        # Test blockchain integrity (if we have blocks)
        try:
            response = requests.get(f"{self.base_url}/blockchain", headers=self.headers)
            if response.status_code == 200:
                data = response.json()
                chain = data.get("chain", [])
                
                if len(chain) > 1:
                    # Verify hash chain integrity
                    integrity_valid = True
                    for i in range(1, len(chain)):
                        current_block = chain[i]
                        previous_block = chain[i-1]
                        
                        if current_block.get("previous_hash") != previous_block.get("hash"):
                            integrity_valid = False
                            break
                    
                    if integrity_valid:
                        self.log_result("blockchain", "Hash Chain Integrity", True, "Blockchain hash chain is valid")
                    else:
                        self.log_result("blockchain", "Hash Chain Integrity", False, "Blockchain hash chain is broken")
                else:
                    self.log_result("blockchain", "Hash Chain Integrity", True, "Insufficient blocks for chain validation (expected)")
            
        except Exception as e:
            self.log_result("blockchain", "Hash Chain Integrity", False, f"Exception: {str(e)}")

    def test_results_and_verification(self):
        """Test election results and vote verification"""
        print("\n=== Testing Results and Verification ===")
        
        if not self.test_election_id:
            self.log_result("verification", "Election Results", False, "No test election ID available")
        else:
            # Test election results
            try:
                response = requests.get(f"{self.base_url}/elections/{self.test_election_id}/results", headers=self.headers)
                if response.status_code == 200:
                    data = response.json()
                    if "election_id" in data and "results" in data and "total_votes" in data:
                        self.log_result("verification", "Election Results", True, f"Results retrieved: {data['total_votes']} total votes")
                    else:
                        self.log_result("verification", "Election Results", False, "Missing required fields in results")
                else:
                    self.log_result("verification", "Election Results", False, f"Status: {response.status_code}, Response: {response.text}")
            except Exception as e:
                self.log_result("verification", "Election Results", False, f"Exception: {str(e)}")

        # Test vote verification (if we have a vote ID)
        if self.test_vote_id:
            try:
                response = requests.get(f"{self.base_url}/verify/{self.test_vote_id}", headers=self.headers)
                if response.status_code == 200:
                    data = response.json()
                    if "vote_id" in data and "is_valid" in data and "block_hash" in data:
                        is_valid = data["is_valid"]
                        self.log_result("verification", "Vote Verification", True, f"Vote verification completed, valid: {is_valid}")
                    else:
                        self.log_result("verification", "Vote Verification", False, "Missing required fields in verification")
                else:
                    self.log_result("verification", "Vote Verification", False, f"Status: {response.status_code}, Response: {response.text}")
            except Exception as e:
                self.log_result("verification", "Vote Verification", False, f"Exception: {str(e)}")
        else:
            self.log_result("verification", "Vote Verification", False, "No vote ID available for verification test")

        # Test user voting history
        if self.user_token:
            user_headers = self.headers.copy()
            user_headers["Authorization"] = f"Bearer {self.user_token}"
            
            try:
                response = requests.get(f"{self.base_url}/user/votes", headers=user_headers)
                if response.status_code == 200:
                    data = response.json()
                    if isinstance(data, list):
                        self.log_result("verification", "User Voting History", True, f"Retrieved {len(data)} votes in user history")
                    else:
                        self.log_result("verification", "User Voting History", False, "Response is not a list")
                else:
                    self.log_result("verification", "User Voting History", False, f"Status: {response.status_code}, Response: {response.text}")
            except Exception as e:
                self.log_result("verification", "User Voting History", False, f"Exception: {str(e)}")

    def run_all_tests(self):
        """Run all tests in sequence"""
        print(f"🚀 Starting Blockchain Voting System Backend Tests")
        print(f"🌐 Testing against: {self.base_url}")
        print("=" * 80)
        
        # Authentication Tests
        self.test_user_registration()
        self.test_admin_login()
        self.test_user_login()
        self.test_jwt_token_validation()
        
        # Election Management Tests
        self.test_election_creation()
        self.test_election_listing()
        self.test_election_details()
        
        # Voting System Tests
        self.test_voting_system()
        
        # Blockchain Tests
        self.test_blockchain_functionality()
        
        # Results and Verification Tests
        self.test_results_and_verification()
        
        # Print summary
        self.print_summary()

    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 80)
        print("🏁 TEST SUMMARY")
        print("=" * 80)
        
        total_passed = 0
        total_failed = 0
        
        for category, results in self.test_results.items():
            passed = results["passed"]
            failed = results["failed"]
            total_passed += passed
            total_failed += failed
            
            print(f"\n📊 {category.upper().replace('_', ' ')}")
            print(f"   ✅ Passed: {passed}")
            print(f"   ❌ Failed: {failed}")
            
            if results["details"]:
                for detail in results["details"]:
                    print(f"   {detail}")
        
        print(f"\n🎯 OVERALL RESULTS")
        print(f"   ✅ Total Passed: {total_passed}")
        print(f"   ❌ Total Failed: {total_failed}")
        print(f"   📈 Success Rate: {(total_passed/(total_passed+total_failed)*100):.1f}%" if (total_passed+total_failed) > 0 else "N/A")
        
        if total_failed == 0:
            print("\n🎉 ALL TESTS PASSED! The blockchain voting system is working correctly.")
        else:
            print(f"\n⚠️  {total_failed} tests failed. Please review the issues above.")

if __name__ == "__main__":
    tester = VotingSystemTester()
    tester.run_all_tests()