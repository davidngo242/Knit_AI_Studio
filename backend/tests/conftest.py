import pytest


@pytest.fixture(autouse=True)
def _isolated_storage(tmp_path, monkeypatch):
    """Mọi test dùng thư mục ứng dụng/thư viện tạm, không chạm %AppData% hay Documents của máy."""
    monkeypatch.setenv("KNITAI_APP_DIR", str(tmp_path / "appdir"))
    monkeypatch.delenv("KNITAI_LIBRARY_DIR", raising=False)
