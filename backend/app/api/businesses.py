"""
EngageBusiness — Businesses API Routes

Endpoints:
  GET    /api/v1/businesses/me          — get current user's business
  POST   /api/v1/businesses             — create a new business (onboarding)
  PUT    /api/v1/businesses/{id}        — update business profile
  POST   /api/v1/businesses/{id}/complete-onboarding
  DELETE /api/v1/businesses/{id}        — deactivate
"""
import logging
from fastapi import APIRouter, HTTPException, status

from app.core.security import AuthUser
from app.schemas.business import BusinessCreate, BusinessUpdate, BusinessResponse
from app.services.business import BusinessService

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/businesses", tags=["Businesses"])


def _not_found():
    raise HTTPException(status_code=404, detail="Business not found.")

def _server_error(e: Exception):
    logger.error("Business API operation failed (%s)", type(e).__name__)
    # Surface a helpful message if Supabase isn't configured yet
    if "not configured" in str(e).lower():
        raise HTTPException(
            status_code=503,
            detail="Database not configured. Set SUPABASE_URL and SUPABASE_SERVICE_KEY in backend/.env.",
        )
    raise HTTPException(status_code=500, detail="A server error occurred.")


@router.get("/me", response_model=BusinessResponse, summary="Get current user's business")
async def get_my_business(current_user: AuthUser):
    try:
        biz = BusinessService.get_by_owner(current_user.id)
    except Exception as e:
        _server_error(e)
    if not biz:
        raise HTTPException(status_code=404, detail="No business profile found. Please complete onboarding.")
    return biz


@router.post("", response_model=BusinessResponse, status_code=201, summary="Create business profile")
async def create_business(data: BusinessCreate, current_user: AuthUser):
    try:
        existing = BusinessService.get_by_owner(current_user.id)
    except Exception as e:
        _server_error(e)
    if existing:
        raise HTTPException(status_code=409, detail="A business profile already exists. Use PUT to update it.")
    try:
        biz = BusinessService.create(current_user.id, data)
    except Exception as e:
        _server_error(e)
    return biz


@router.put("/{business_id}", response_model=BusinessResponse, summary="Update business profile")
async def update_business(business_id: str, data: BusinessUpdate, current_user: AuthUser):
    try:
        biz = BusinessService.update(business_id, current_user.id, data)
    except ValueError:
        _not_found()
    except Exception as e:
        _server_error(e)
    return biz


@router.post("/{business_id}/complete-onboarding", response_model=BusinessResponse, summary="Mark onboarding complete")
async def complete_onboarding(business_id: str, current_user: AuthUser):
    try:
        biz = BusinessService.complete_onboarding(business_id, current_user.id)
    except ValueError:
        _not_found()
    except Exception as e:
        _server_error(e)
    return biz


@router.delete("/{business_id}", status_code=204, summary="Deactivate business")
async def deactivate_business(business_id: str, current_user: AuthUser):
    try:
        BusinessService.deactivate(business_id, current_user.id)
    except Exception as e:
        _server_error(e)
