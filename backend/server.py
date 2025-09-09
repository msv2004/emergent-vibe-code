from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import hashlib
import json
import jwt
from passlib.context import CryptContext
import base64
import re
import random

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = "your-secret-key-change-in-production"

# Helper functions for blockchain simulation
def calculate_hash(data: dict) -> str:
    """Calculate SHA-256 hash of data"""
    json_str = json.dumps(data, sort_keys=True)
    return hashlib.sha256(json_str.encode()).hexdigest()

def prepare_for_mongo(data):
    """Convert datetime objects to ISO strings for MongoDB storage"""
    if isinstance(data, dict):
        for key, value in data.items():
            if isinstance(value, datetime):
                data[key] = value.isoformat()
    return data

def parse_datetime_from_mongo(data):
    """Convert ISO string datetime fields back to datetime objects"""
    if isinstance(data, dict):
        for key, value in data.items():
            if isinstance(value, str) and key in ['start_time', 'end_time', 'created_at', 'timestamp']:
                try:
                    # Parse ISO format datetime string
                    data[key] = datetime.fromisoformat(value.replace('Z', '+00:00'))
                except (ValueError, AttributeError):
                    pass  # Keep original value if parsing fails
    return data

def validate_aadhar(aadhar_number: str) -> bool:
    """Validate Aadhar number format (12 digits)"""
    pattern = r'^\d{12}$'
    return bool(re.match(pattern, aadhar_number))

def generate_otp() -> str:
    """Generate 6-digit OTP"""
    return str(random.randint(100000, 999999))

# Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    email: str
    password_hash: str
    aadhar_number: Optional[str] = None
    phone_number: Optional[str] = None
    photo_data: Optional[str] = None  # Base64 encoded photo
    is_admin: bool = False
    is_verified: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    username: str
    email: str
    password: str
    aadhar_number: Optional[str] = None
    phone_number: Optional[str] = None

class UserLogin(BaseModel):
    username: str
    password: str

class AadharVerification(BaseModel):
    aadhar_number: str
    phone_number: str

class OTPVerification(BaseModel):
    aadhar_number: str
    otp: str

class Party(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    symbol: str
    logo_data: Optional[str] = None  # Base64 encoded logo
    description: Optional[str] = None
    founded_year: Optional[int] = None
    category: str = "national"  # regional, national, international
    region: Optional[str] = None  # state/region for regional parties
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PartyCreate(BaseModel):
    name: str
    symbol: str
    description: Optional[str] = None
    founded_year: Optional[int] = None
    category: str = "national"
    region: Optional[str] = None

class Region(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    state: str
    type: str = "constituency"  # constituency, state, district
    description: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class RegionCreate(BaseModel):
    name: str
    state: str
    type: str = "constituency"
    description: Optional[str] = None

class Candidate(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    party_id: str
    description: str
    age: Optional[int] = None
    education: Optional[str] = None
    image_url: Optional[str] = None

class Election(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    candidates: List[Candidate]
    start_time: datetime
    end_time: datetime
    is_active: bool = True
    is_declared: bool = False
    constituency: Optional[str] = None
    election_type: str = "general"  # general, local, special
    created_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ElectionCreate(BaseModel):
    title: str
    description: str
    candidates: List[Candidate]
    start_time: datetime
    end_time: datetime
    constituency: Optional[str] = None
    election_type: str = "general"

class Vote(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    election_id: str
    candidate_id: str
    voter_id: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    block_hash: str
    previous_hash: str

class VoteCreate(BaseModel):
    election_id: str
    candidate_id: str

class Block(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    index: int
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    data: Dict[str, Any]
    previous_hash: str
    hash: str
    nonce: int = 0

class VoteResult(BaseModel):
    candidate_id: str
    candidate_name: str
    party_name: str
    vote_count: int
    percentage: float

class ElectionResults(BaseModel):
    election_id: str
    election_title: str
    total_votes: int
    results: List[VoteResult]
    is_finalized: bool

class AdminStats(BaseModel):
    total_users: int
    total_parties: int
    total_elections: int
    active_elections: int
    total_votes: int

# Authentication helpers
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    return jwt.encode(data, SECRET_KEY, algorithm="HS256")

def verify_token(token: str):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
        return payload.get("sub")
    except jwt.PyJWTError:
        return None

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    user_id = verify_token(credentials.credentials)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    
    return User(**user)

async def get_admin_user(current_user: User = Depends(get_current_user)):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# Blockchain functions
async def get_last_block():
    """Get the last block in the chain"""
    last_block = await db.blocks.find().sort("index", -1).limit(1).to_list(1)
    return last_block[0] if last_block else None

async def create_genesis_block():
    """Create the first block if it doesn't exist"""
    existing_block = await db.blocks.find_one({"index": 0})
    if not existing_block:
        genesis_block = Block(
            index=0,
            data={"message": "Genesis Block - BLOCK VOTES Blockchain"},
            previous_hash="0",
            hash="",
            nonce=0
        )
        genesis_block.hash = calculate_hash({
            "index": genesis_block.index,
            "timestamp": genesis_block.timestamp.isoformat(),
            "data": genesis_block.data,
            "previous_hash": genesis_block.previous_hash,
            "nonce": genesis_block.nonce
        })
        
        await db.blocks.insert_one(prepare_for_mongo(genesis_block.dict()))

async def add_vote_to_blockchain(vote_data: dict):
    """Add a vote to the blockchain"""
    last_block = await get_last_block()
    if not last_block:
        await create_genesis_block()
        last_block = await get_last_block()
    
    new_block = Block(
        index=last_block["index"] + 1,
        data=vote_data,
        previous_hash=last_block["hash"],
        hash="",
        nonce=0
    )
    
    new_block.hash = calculate_hash({
        "index": new_block.index,
        "timestamp": new_block.timestamp.isoformat(),
        "data": new_block.data,
        "previous_hash": new_block.previous_hash,
        "nonce": new_block.nonce
    })
    
    await db.blocks.insert_one(prepare_for_mongo(new_block.dict()))
    return new_block.hash

# API Routes - Authentication
@api_router.post("/register")
async def register(user_data: UserCreate):
    # Check if user exists
    existing = await db.users.find_one({"$or": [{"username": user_data.username}, {"email": user_data.email}]})
    if existing:
        raise HTTPException(status_code=400, detail="User already exists")
    
    # Validate Aadhar if provided
    if user_data.aadhar_number and not validate_aadhar(user_data.aadhar_number):
        raise HTTPException(status_code=400, detail="Invalid Aadhar number format")
    
    # Create user
    user = User(
        username=user_data.username,
        email=user_data.email,
        password_hash=get_password_hash(user_data.password),
        aadhar_number=user_data.aadhar_number,
        phone_number=user_data.phone_number
    )
    
    await db.users.insert_one(prepare_for_mongo(user.dict()))
    
    # Create token
    token = create_access_token({"sub": user.id})
    return {"access_token": token, "token_type": "bearer", "user": {"id": user.id, "username": user.username, "is_admin": user.is_admin}}

@api_router.post("/login")
async def login(login_data: UserLogin):
    user = await db.users.find_one({"username": login_data.username})
    if not user or not verify_password(login_data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token({"sub": user["id"]})
    return {"access_token": token, "token_type": "bearer", "user": {"id": user["id"], "username": user["username"], "is_admin": user["is_admin"]}}

# Aadhar Authentication Routes
@api_router.post("/aadhar/verify")
async def verify_aadhar(aadhar_data: AadharVerification):
    if not validate_aadhar(aadhar_data.aadhar_number):
        raise HTTPException(status_code=400, detail="Invalid Aadhar number format")
    
    # Generate and store OTP (in production, send via SMS)
    otp = generate_otp()
    await db.otp_store.insert_one({
        "aadhar_number": aadhar_data.aadhar_number,
        "phone_number": aadhar_data.phone_number,
        "otp": otp,
        "created_at": datetime.now(timezone.utc),
        "expires_at": datetime.now(timezone.utc).replace(minute=datetime.now(timezone.utc).minute + 5)
    })
    
    # In production, send OTP via SMS API
    # For demo, return OTP (remove in production)
    return {"message": "OTP sent successfully", "demo_otp": otp}

@api_router.post("/aadhar/verify-otp")
async def verify_otp(otp_data: OTPVerification):
    # Find OTP record
    otp_record = await db.otp_store.find_one({
        "aadhar_number": otp_data.aadhar_number,
        "otp": otp_data.otp
    })
    
    if not otp_record:
        raise HTTPException(status_code=400, detail="Invalid OTP")
    
    # Check if OTP expired
    if datetime.now(timezone.utc) > otp_record["expires_at"]:
        await db.otp_store.delete_one({"_id": otp_record["_id"]})
        raise HTTPException(status_code=400, detail="OTP expired")
    
    # Mark user as verified if exists
    await db.users.update_one(
        {"aadhar_number": otp_data.aadhar_number},
        {"$set": {"is_verified": True}}
    )
    
    # Clean up OTP
    await db.otp_store.delete_one({"_id": otp_record["_id"]})
    
    return {"message": "Aadhar verified successfully"}

# Admin Routes - Region Management
@api_router.post("/admin/regions", response_model=Region)
async def create_region(region_data: RegionCreate, admin_user: User = Depends(get_admin_user)):
    region = Region(**region_data.dict())
    await db.regions.insert_one(prepare_for_mongo(region.dict()))
    return region

@api_router.get("/admin/regions", response_model=List[Region])
async def get_regions(admin_user: User = Depends(get_admin_user)):
    regions = await db.regions.find().to_list(length=None)
    return [Region(**region) for region in regions]

@api_router.delete("/admin/regions/{region_id}")
async def delete_region(region_id: str, admin_user: User = Depends(get_admin_user)):
    result = await db.regions.delete_one({"id": region_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Region not found")
    return {"message": "Region deleted successfully"}

# Admin Routes - Party Management
@api_router.post("/admin/parties", response_model=Party)
async def create_party(party_data: PartyCreate, admin_user: User = Depends(get_admin_user)):
    # Check if party name or symbol already exists
    existing = await db.parties.find_one({"$or": [{"name": party_data.name}, {"symbol": party_data.symbol}]})
    if existing:
        raise HTTPException(status_code=400, detail="Party name or symbol already exists")
    
    party = Party(**party_data.dict())
    await db.parties.insert_one(prepare_for_mongo(party.dict()))
    return party

@api_router.get("/admin/parties", response_model=List[Party])
async def get_parties(admin_user: User = Depends(get_admin_user)):
    parties = await db.parties.find().to_list(length=None)
    return [Party(**party) for party in parties]

@api_router.put("/admin/parties/{party_id}")
async def update_party(party_id: str, party_data: PartyCreate, admin_user: User = Depends(get_admin_user)):
    result = await db.parties.update_one(
        {"id": party_id},
        {"$set": prepare_for_mongo(party_data.dict())}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Party not found")
    return {"message": "Party updated successfully"}

@api_router.delete("/admin/parties/{party_id}")
async def delete_party(party_id: str, admin_user: User = Depends(get_admin_user)):
    # Check if party is used in any elections
    elections_with_party = await db.elections.find_one({"candidates.party_id": party_id})
    if elections_with_party:
        raise HTTPException(status_code=400, detail="Cannot delete party that is used in elections")
    
    result = await db.parties.delete_one({"id": party_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Party not found")
    return {"message": "Party deleted successfully"}

# Admin Routes - User Management
@api_router.get("/admin/users", response_model=List[User])
async def get_users(admin_user: User = Depends(get_admin_user)):
    users = await db.users.find().to_list(length=None)
    return [User(**user) for user in users]

@api_router.post("/admin/users", response_model=User)
async def create_user(user_data: UserCreate, admin_user: User = Depends(get_admin_user)):
    # Check if user exists
    existing = await db.users.find_one({"$or": [{"username": user_data.username}, {"email": user_data.email}]})
    if existing:
        raise HTTPException(status_code=400, detail="User already exists")
    
    # Validate Aadhar if provided
    if user_data.aadhar_number and not validate_aadhar(user_data.aadhar_number):
        raise HTTPException(status_code=400, detail="Invalid Aadhar number format")
    
    user = User(
        username=user_data.username,
        email=user_data.email,
        password_hash=get_password_hash(user_data.password),
        aadhar_number=user_data.aadhar_number,
        phone_number=user_data.phone_number
    )
    
    await db.users.insert_one(prepare_for_mongo(user.dict()))
    return user

@api_router.delete("/admin/users/{user_id}")
async def delete_user(user_id: str, admin_user: User = Depends(get_admin_user)):
    if user_id == admin_user.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own account")
    
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted successfully"}

@api_router.put("/admin/users/{user_id}/admin")
async def toggle_admin(user_id: str, admin_user: User = Depends(get_admin_user)):
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    new_admin_status = not user["is_admin"]
    await db.users.update_one(
        {"id": user_id},
        {"$set": {"is_admin": new_admin_status}}
    )
    
    return {"message": f"User {'promoted to' if new_admin_status else 'demoted from'} admin"}

# Admin Routes - Election Management
@api_router.post("/admin/elections", response_model=Election)
async def create_election(election_data: ElectionCreate, admin_user: User = Depends(get_admin_user)):
    election = Election(
        **election_data.dict(),
        created_by=admin_user.id
    )
    
    await db.elections.insert_one(prepare_for_mongo(election.dict()))
    return election

@api_router.put("/admin/elections/{election_id}/declare")
async def declare_election(election_id: str, admin_user: User = Depends(get_admin_user)):
    result = await db.elections.update_one(
        {"id": election_id},
        {"$set": {"is_declared": True}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Election not found")
    return {"message": "Election declared successfully"}

@api_router.delete("/admin/elections/{election_id}")
async def delete_election(election_id: str, admin_user: User = Depends(get_admin_user)):
    # Check if election has votes
    votes = await db.votes.find_one({"election_id": election_id})
    if votes:
        raise HTTPException(status_code=400, detail="Cannot delete election with votes")
    
    result = await db.elections.delete_one({"id": election_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Election not found")
    return {"message": "Election deleted successfully"}

# Admin Dashboard
@api_router.get("/admin/stats", response_model=AdminStats)
async def get_admin_stats(admin_user: User = Depends(get_admin_user)):
    total_users = await db.users.count_documents({})
    total_parties = await db.parties.count_documents({})
    total_elections = await db.elections.count_documents({})
    
    now = datetime.now(timezone.utc)
    active_elections = await db.elections.count_documents({
        "start_time": {"$lte": now},
        "end_time": {"$gte": now}
    })
    
    total_votes = await db.votes.count_documents({})
    
    return AdminStats(
        total_users=total_users,
        total_parties=total_parties,
        total_elections=total_elections,
        active_elections=active_elections,
        total_votes=total_votes
    )

# Regular API Routes
@api_router.get("/parties", response_model=List[Party])
async def get_all_parties():
    parties = await db.parties.find().to_list(length=None)
    return [Party(**party) for party in parties]

@api_router.post("/elections", response_model=Election)
async def create_election_regular(election_data: ElectionCreate, current_user: User = Depends(get_current_user)):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Only admins can create elections")
    
    election = Election(
        **election_data.dict(),
        created_by=current_user.id
    )
    
    await db.elections.insert_one(prepare_for_mongo(election.dict()))
    return election

@api_router.get("/elections", response_model=List[Election])
async def get_elections():
    elections = await db.elections.find().to_list(length=None)
    return [Election(**election) for election in elections]

@api_router.get("/elections/{election_id}", response_model=Election)
async def get_election(election_id: str):
    election = await db.elections.find_one({"id": election_id})
    if not election:
        raise HTTPException(status_code=404, detail="Election not found")
    return Election(**election)

@api_router.post("/vote")
async def cast_vote(vote_data: VoteCreate, current_user: User = Depends(get_current_user)):
    # Check if user has Aadhar number
    if not current_user.aadhar_number:
        raise HTTPException(status_code=400, detail="Aadhar number required for voting. Please update your profile.")
    
    # Check if user is verified (has completed Aadhar OTP verification)
    if not current_user.is_verified:
        raise HTTPException(status_code=400, detail="Please verify your Aadhar number with OTP before voting")
    
    # Check if election exists and is active
    election = await db.elections.find_one({"id": vote_data.election_id})
    if not election:
        raise HTTPException(status_code=404, detail="Election not found")
    
    # Parse datetime fields from MongoDB
    election = parse_datetime_from_mongo(election)
    
    now = datetime.now(timezone.utc)
    if now < election["start_time"] or now > election["end_time"]:
        raise HTTPException(status_code=400, detail="Election is not active")
    
    # Check if user already voted
    existing_vote = await db.votes.find_one({"election_id": vote_data.election_id, "voter_id": current_user.id})
    if existing_vote:
        raise HTTPException(status_code=400, detail="You have already voted in this election")
    
    # Verify candidate exists in election
    candidate_exists = any(c["id"] == vote_data.candidate_id for c in election["candidates"])
    if not candidate_exists:
        raise HTTPException(status_code=400, detail="Invalid candidate")
    
    # Get previous block hash
    last_block = await get_last_block()
    previous_hash = last_block["hash"] if last_block else "0"
    
    # Create vote
    vote = Vote(
        election_id=vote_data.election_id,
        candidate_id=vote_data.candidate_id,
        voter_id=current_user.id,
        previous_hash=previous_hash,
        block_hash=""  # Will be set after blockchain addition
    )
    
    # Add to blockchain
    vote_blockchain_data = {
        "vote_id": vote.id,
        "election_id": vote.election_id,
        "candidate_id": vote.candidate_id,
        "voter_id": vote.voter_id,
        "voter_aadhar": current_user.aadhar_number[-4:],  # Store only last 4 digits for privacy
        "timestamp": vote.timestamp.isoformat()
    }
    
    block_hash = await add_vote_to_blockchain(vote_blockchain_data)
    vote.block_hash = block_hash
    
    # Store vote
    await db.votes.insert_one(prepare_for_mongo(vote.dict()))
    
    return {"message": "Vote cast successfully and recorded on blockchain", "block_hash": block_hash, "vote_id": vote.id}

@api_router.get("/elections/{election_id}/results", response_model=ElectionResults)
async def get_election_results(election_id: str):
    election = await db.elections.find_one({"id": election_id})
    if not election:
        raise HTTPException(status_code=404, detail="Election not found")
    
    # Parse datetime fields from MongoDB
    election = parse_datetime_from_mongo(election)
    
    # Get all votes for this election
    votes = await db.votes.find({"election_id": election_id}).to_list(length=None)
    total_votes = len(votes)
    
    # Count votes per candidate
    vote_counts = {}
    for vote in votes:
        candidate_id = vote["candidate_id"]
        vote_counts[candidate_id] = vote_counts.get(candidate_id, 0) + 1
    
    # Build results with party information
    results = []
    parties = await db.parties.find().to_list(length=None)
    party_dict = {party["id"]: party["name"] for party in parties}
    
    for candidate in election["candidates"]:
        vote_count = vote_counts.get(candidate["id"], 0)
        percentage = (vote_count / total_votes * 100) if total_votes > 0 else 0
        
        party_name = party_dict.get(candidate["party_id"], "Independent")
        
        results.append(VoteResult(
            candidate_id=candidate["id"],
            candidate_name=candidate["name"],
            party_name=party_name,
            vote_count=vote_count,
            percentage=round(percentage, 2)
        ))
    
    # Sort by vote count (descending)
    results.sort(key=lambda x: x.vote_count, reverse=True)
    
    return ElectionResults(
        election_id=election_id,
        election_title=election["title"],
        total_votes=total_votes,
        results=results,
        is_finalized=datetime.now(timezone.utc) > election["end_time"]
    )

@api_router.get("/verify/{vote_id}")
async def verify_vote(vote_id: str):
    vote = await db.votes.find_one({"id": vote_id})
    if not vote:
        raise HTTPException(status_code=404, detail="Vote not found")
    
    # Parse datetime fields from MongoDB
    vote = parse_datetime_from_mongo(vote)
    
    # Find the block containing this vote
    block = await db.blocks.find_one({"data.vote_id": vote_id})
    if not block:
        raise HTTPException(status_code=404, detail="Vote block not found")
    
    # Parse datetime fields from MongoDB for block
    block = parse_datetime_from_mongo(block)
    
    # Verify block hash
    calculated_hash = calculate_hash({
        "index": block["index"],
        "timestamp": block["timestamp"] if isinstance(block["timestamp"], str) else block["timestamp"].isoformat(),
        "data": block["data"],
        "previous_hash": block["previous_hash"],
        "nonce": block["nonce"]
    })
    
    is_valid = calculated_hash == block["hash"]
    
    return {
        "vote_id": vote_id,
        "block_index": block["index"],
        "block_hash": block["hash"],
        "is_valid": is_valid,
        "timestamp": vote["timestamp"],
        "verification_hash": calculated_hash
    }

@api_router.get("/blockchain")
async def get_blockchain():
    blocks = await db.blocks.find().sort("index", 1).to_list(length=None)
    
    # Convert MongoDB ObjectId to string and handle datetime serialization
    serializable_blocks = []
    for block in blocks:
        # Remove MongoDB ObjectId field
        if "_id" in block:
            del block["_id"]
        
        # Parse and convert datetime fields to ISO strings for JSON serialization
        block = parse_datetime_from_mongo(block)
        if isinstance(block.get("timestamp"), datetime):
            block["timestamp"] = block["timestamp"].isoformat()
        
        serializable_blocks.append(block)
    
    return {"chain": serializable_blocks, "length": len(serializable_blocks)}

@api_router.get("/user/votes")
async def get_user_votes(current_user: User = Depends(get_current_user)):
    votes = await db.votes.find({"voter_id": current_user.id}).to_list(length=None)
    
    # Get election details for each vote
    vote_details = []
    for vote in votes:
        election = await db.elections.find_one({"id": vote["election_id"]})
        candidate = next((c for c in election["candidates"] if c["id"] == vote["candidate_id"]), None)
        
        vote_details.append({
            "vote_id": vote["id"],
            "election_id": vote["election_id"],
            "election_title": election["title"],
            "candidate_name": candidate["name"] if candidate else "Unknown",
            "timestamp": vote["timestamp"],
            "block_hash": vote["block_hash"]
        })
    
    return vote_details

# File upload endpoints
@api_router.post("/upload/user-photo")
async def upload_user_photo(file: UploadFile = File(...), current_user: User = Depends(get_current_user)):
    if not file.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    # Read and encode file
    file_content = await file.read()
    encoded_content = base64.b64encode(file_content).decode('utf-8')
    
    # Update user photo
    await db.users.update_one(
        {"id": current_user.id},
        {"$set": {"photo_data": encoded_content}}
    )
    
    return {"message": "Photo uploaded successfully"}

@api_router.post("/admin/upload/party-logo/{party_id}")
async def upload_party_logo(party_id: str, file: UploadFile = File(...), admin_user: User = Depends(get_admin_user)):
    if not file.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    # Read and encode file
    file_content = await file.read()
    encoded_content = base64.b64encode(file_content).decode('utf-8')
    
    # Update party logo
    result = await db.parties.update_one(
        {"id": party_id},
        {"$set": {"logo_data": encoded_content}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Party not found")
    
    return {"message": "Party logo uploaded successfully"}

# Initialize genesis block and sample data on startup
@app.on_event("startup")
async def startup_event():
    await create_genesis_block()
    
    # Create admin user if doesn't exist
    admin = await db.users.find_one({"username": "admin"})
    if not admin:
        admin_user = User(
            username="admin",
            email="admin@blockvotes.com",
            password_hash=get_password_hash("admin123"),
            is_admin=True,
            is_verified=True
        )
        await db.users.insert_one(prepare_for_mongo(admin_user.dict()))
    
    # Create sample parties if don't exist
    existing_parties = await db.parties.count_documents({})
    if existing_parties == 0:
        sample_parties = [
            Party(name="Bharatiya Janata Party", symbol="Lotus", description="India's largest political party", category="national"),
            Party(name="Indian National Congress", symbol="Hand", description="One of India's oldest political parties", category="national"),
            Party(name="Aam Aadmi Party", symbol="Broom", description="Anti-corruption political party", category="regional", region="Delhi"),
            Party(name="All India Trinamool Congress", symbol="Flower", description="West Bengal regional party", category="regional", region="West Bengal"),
            Party(name="Dravida Munnetra Kazhagam", symbol="Rising Sun", description="Tamil Nadu regional party", category="regional", region="Tamil Nadu"),
            Party(name="Shiv Sena", symbol="Bow and Arrow", description="Maharashtra regional party", category="regional", region="Maharashtra"),
            Party(name="Independent", symbol="Cricket Ball", description="Independent candidates", category="national"),
        ]
        
        for party in sample_parties:
            await db.parties.insert_one(prepare_for_mongo(party.dict()))
    
    # Create sample regions if don't exist
    existing_regions = await db.regions.count_documents({})
    if existing_regions == 0:
        sample_regions = [
            Region(name="New Delhi", state="Delhi", type="constituency", description="Parliamentary constituency in Delhi"),
            Region(name="Mumbai North", state="Maharashtra", type="constituency", description="Parliamentary constituency in Mumbai"),
            Region(name="Chennai Central", state="Tamil Nadu", type="constituency", description="Parliamentary constituency in Chennai"),
            Region(name="Kolkata North", state="West Bengal", type="constituency", description="Parliamentary constituency in Kolkata"),
            Region(name="Bangalore South", state="Karnataka", type="constituency", description="Parliamentary constituency in Bangalore"),
            Region(name="Hyderabad", state="Telangana", type="constituency", description="Parliamentary constituency in Hyderabad"),
        ]
        
        for region in sample_regions:
            await db.regions.insert_one(prepare_for_mongo(region.dict()))

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()