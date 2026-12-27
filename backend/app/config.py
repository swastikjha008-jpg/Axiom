from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# queries, sources, research iterations
MODES = {"quick": (3, 8, 1), "deep": (8, 20, 3), "expert": (15, 35, 4)}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    app_env: str = "development"
    providers: str = "live"  # live | fake
    database_url: str = "sqlite+aiosqlite:///./axiom.db"
    openrouter_api_key: str = ""
    tavily_api_key: str = ""
    planner_model: str = ""
    verifier_model: str = ""
    synthesizer_model: str = ""
    frontend_url: str = "http://localhost:3000"
    auth_mode: str = "local"  # local | apikey
    api_keys: str = ""  # owner:key,owner2:key2
    max_concurrent_research: int = 2
    max_research_duration: int = 600
    max_session_tokens: int = 100_000

    @field_validator("database_url")
    @classmethod
    def asyncpg_url(cls, url: str) -> str:
        """Accept a Neon connection string as copied from its dashboard."""
        if not url.startswith(("postgres://", "postgresql://")):
            return url
        p = urlsplit(url)
        q = dict(parse_qsl(p.query))
        q.pop("channel_binding", None)
        if "sslmode" in q:
            q["ssl"] = q.pop("sslmode")
        return urlunsplit(("postgresql+asyncpg", p.netloc, p.path, urlencode(q), ""))

    def check(self) -> None:
        if self.providers == "live":
            names = ["openrouter_api_key", "tavily_api_key", "planner_model",
                     "verifier_model", "synthesizer_model"]
            missing = [n.upper() for n in names if not getattr(self, n)]
            if missing:
                raise RuntimeError(f"Missing configuration: {', '.join(missing)}")
        if self.app_env == "production" and (self.auth_mode != "apikey" or not self.api_keys):
            raise RuntimeError("Production requires AUTH_MODE=apikey and API_KEYS")
