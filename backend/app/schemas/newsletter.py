from pydantic import BaseModel, EmailStr, ConfigDict


class NewsletterSubscribeRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    email: EmailStr


class NewsletterSubscribeResponse(BaseModel):
    message: str