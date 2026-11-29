import os
import sys
import shutil
import socket
import string
import mimetypes
import datetime
import secrets
import json
import uuid
import asyncio
import time
import hashlib
from pathlib import Path
from typing import List, Optional, Dict, Any
from pydantic import BaseModel

try:
    from PIL import Image as PILImage, ImageOps as PILImageOps
    PIL_AVAILABLE = True
except ImportError:
    PIL_AVAILABLE = False

try:
    from fastapi import FastAPI, HTTPException, Query, Response, Request, Header, Depends, Form, UploadFile, File
    from fastapi.middleware.cors import CORSMiddleware
    from fastapi.responses import FileResponse, StreamingResponse
    import uvicorn
except ImportError:
    sys.exit(1)

mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("image/heic", ".heic")
mimetypes.add_type("image/avif", ".avif")
mimetypes.add_type("video/mp4", ".mp4")
mimetypes.add_type("video/webm", ".webm")
mimetypes.add_type("video/x-matroska", ".mkv")
mimetypes.add_type("video/quicktime", ".mov")
mimetypes.add_type("audio/mpeg", ".mp3")
mimetypes.add_type("audio/wav", ".wav")
mimetypes.add_type("audio/x-m4a", ".m4a")
mimetypes.add_type("audio/aac", ".aac")
mimetypes.add_type("audio/flac", ".flac")
mimetypes.add_type("audio/ogg", ".ogg")

SECRETS_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".server_secret")
THUMB_CACHE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".thumb_cache")
os.makedirs(THUMB_CACHE_DIR, exist_ok=True)

def generate_fresh_secrets():
    env_otp = os.environ.get("SERVER_OTP", "").strip().upper()
    chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    new_otp = env_otp or "".join(secrets.choice(chars) for _ in range(6))
    new_token = secrets.token_urlsafe(32)
    try:
        with open(SECRETS_FILE, "w", encoding="utf-8") as f:
            f.write(f"{new_otp}:{new_token}")
    except Exception:
        pass
    return new_otp, new_token

def load_or_generate_secrets():
    env_otp = os.environ.get("SERVER_OTP", "").strip().upper()
    if env_otp:
        return env_otp, secrets.token_urlsafe(32)
    if os.path.exists(SECRETS_FILE):
        try:
            with open(SECRETS_FILE, "r", encoding="utf-8") as f:
                content = f.read().strip()
            if ":" in content:
                saved_otp, saved_token = content.split(":", 1)
                if len(saved_otp) >= 4 and len(saved_token) >= 16:
                    return saved_otp.strip().upper(), saved_token.strip()
        except Exception:
            pass
    return generate_fresh_secrets()

CURRENT_OTP, SERVER_SESSION_TOKEN = load_or_generate_secrets()

def get_or_create_thumbnail(file_path: str, max_size: int = 800) -> Optional[str]:
    if not PIL_AVAILABLE or not os.path.exists(file_path):
        return None
    try:
        stat = os.stat(file_path)
        cache_key = hashlib.md5(f"{file_path}_{stat.st_mtime}_{stat.st_size}_{max_size}_hd".encode("utf-8")).hexdigest()
        thumb_path = os.path.join(THUMB_CACHE_DIR, f"{cache_key}.webp")
        if os.path.exists(thumb_path):
            return thumb_path
        with PILImage.open(file_path) as img:
            img = PILImageOps.exif_transpose(img)
            img.thumbnail((max_size, max_size), PILImage.Resampling.LANCZOS)
            if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
                img.save(thumb_path, "WEBP", quality=90, method=4)
            else:
                img = img.convert("RGB")
                img.save(thumb_path, "WEBP", quality=90, method=4)
        return thumb_path
    except Exception:
        return None

TRASH_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".trash_bin")
TRASH_INDEX_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".trash_index.json")
SETTINGS_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".server_settings.json")
os.makedirs(TRASH_DIR, exist_ok=True)

def get_settings() -> Dict[str, Any]:
    if os.path.exists(SETTINGS_FILE):
        try:
            with open(SETTINGS_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return {"trashRetentionDays": 30}

def save_settings(data: Dict[str, Any]):
    try:
        with open(SETTINGS_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
    except Exception:
        pass

def load_trash_index() -> List[Dict[str, Any]]:
    if os.path.exists(TRASH_INDEX_FILE):
        try:
            with open(TRASH_INDEX_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return []

def save_trash_index(data: List[Dict[str, Any]]):
    try:
        with open(TRASH_INDEX_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
    except Exception:
        pass

def format_remaining_time(expires_iso: str) -> tuple[str, int]:
    try:
        expires_dt = datetime.datetime.fromisoformat(expires_iso)
        now = datetime.datetime.now()
        delta = expires_dt - now
        total_seconds = delta.total_seconds()
        if total_seconds <= 0:
            return ("Kadaluwarsa", 0)
        days = delta.days
        hours = int(total_seconds // 3600)
        if days > 1:
            return (f"Sisa {days} hari", days)
        elif days == 1:
            return ("Sisa 1 hari", 1)
        elif hours > 1:
            return (f"Sisa {hours} jam", 0)
        else:
            mins = max(1, int(total_seconds // 60))
            return (f"Sisa {mins} menit", 0)
    except Exception:
        return ("30 hari", 30)

def cleanup_expired_trash():
    items = load_trash_index()
    now = datetime.datetime.now()
    survived = []
    changed = False

    for item in items:
        try:
            exp = datetime.datetime.fromisoformat(item["expiresAt"])
            if now >= exp:
                fpath = item.get("trashedFilePath")
                if fpath and os.path.exists(fpath):
                    if os.path.isdir(fpath):
                        shutil.rmtree(fpath, ignore_errors=True)
                    else:
                        os.remove(fpath)
                changed = True
            else:
                survived.append(item)
        except Exception:
            survived.append(item)

    if changed:
        save_trash_index(survived)

SYNC_SUBSCRIBERS: List[asyncio.Queue] = []
LAST_SYNC_TIMESTAMP: float = time.time()

def broadcast_sync(action: str, storage_id: Optional[str] = None, path: Optional[str] = None):
    global LAST_SYNC_TIMESTAMP
    LAST_SYNC_TIMESTAMP = time.time()
    payload = {
        "action": action,
        "storageId": storage_id,
        "path": path,
        "timestamp": LAST_SYNC_TIMESTAMP
    }
    for q in list(SYNC_SUBSCRIBERS):
        try:
            q.put_nowait(payload)
        except Exception:
            pass

app = FastAPI(title="Dynamic Laptop Storage Server", version="2.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_local_ip() -> str:
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"

def format_size(bytes_size: int) -> str:
    if bytes_size < 1024:
        return f"{bytes_size} B"
    elif bytes_size < 1024 * 1024:
        return f"{bytes_size / 1024:.1f} KB"
    elif bytes_size < 1024 * 1024 * 1024:
        return f"{bytes_size / (1024 * 1024):.1f} MB"
    elif bytes_size < 1024 * 1024 * 1024 * 1024:
        return f"{bytes_size / (1024 * 1024 * 1024):.2f} GB"
    else:
        return f"{bytes_size / (1024 * 1024 * 1024 * 1024):.2f} TB"

def verify_token(
    request: Request,
    x_session_token: Optional[str] = Header(None),
    token: Optional[str] = Query(None)
):
    client_host = request.client.host if request.client else ""
    if client_host in ("127.0.0.1", "::1", "localhost"):
        return True
    provided = x_session_token or token or request.query_params.get("token")
    if not provided:
        raise HTTPException(
            status_code=401,
            detail="Akses ditolak. Sesi belum dipasangkan dengan server laptop."
        )
    if provided == SERVER_SESSION_TOKEN:
        return True
    if os.path.exists(SECRETS_FILE):
        try:
            with open(SECRETS_FILE, "r", encoding="utf-8") as f:
                c = f.read().strip()
            if ":" in c:
                _, file_token = c.split(":", 1)
                if provided == file_token.strip():
                    return True
        except Exception:
            pass
    raise HTTPException(
        status_code=401,
        detail="Akses ditolak. Token otentikasi/OTP tidak valid atau belum dipasangkan."
    )

def get_windows_drives() -> List[Dict[str, Any]]:
    drives = []
    if sys.platform != "win32":
        return drives

    try:
        import ctypes
        kernel32 = ctypes.windll.kernel32
        bitmask = kernel32.GetLogicalDrives()

        for letter in string.ascii_uppercase:
            if bitmask & 1:
                drive_path = f"{letter}:\\"
                drive_type_code = kernel32.GetDriveTypeW(drive_path)

                if drive_type_code == 5:
                    bitmask >>= 1
                    continue

                vol_name_buf = ctypes.create_unicode_buffer(1024)
                fs_name_buf = ctypes.create_unicode_buffer(1024)
                res = kernel32.GetVolumeInformationW(
                    drive_path,
                    vol_name_buf,
                    ctypes.sizeof(vol_name_buf),
                    None,
                    None,
                    None,
                    fs_name_buf,
                    ctypes.sizeof(fs_name_buf)
                )

                volume_label = vol_name_buf.value.strip() if res else ""
                fs_type = fs_name_buf.value.strip() if res else ""

                is_removable = (drive_type_code == 2)
                type_str = "external" if is_removable else "drive"

                if volume_label:
                    display_name = f"{volume_label} ({letter}:)"
                elif is_removable:
                    display_name = f"USB Eksternal ({letter}:)"
                elif letter == "C":
                    display_name = f"Local Disk System ({letter}:)"
                else:
                    display_name = f"Local Disk ({letter}:)"

                total_space = ""
                free_space = ""
                try:
                    usage = shutil.disk_usage(drive_path)
                    total_space = format_size(usage.total)
                    free_space = format_size(usage.free)
                except Exception:
                    pass

                storage_id = f"drive-{letter.lower()}"
                desc = f"Drive {letter}: ({fs_type})" if fs_type else f"Drive {letter}:"
                if is_removable:
                    desc += " [Penyimpanan Eksternal / USB]"

                drives.append({
                    "id": storage_id,
                    "name": display_name,
                    "path": drive_path,
                    "type": type_str,
                    "description": desc,
                    "totalSpace": total_space,
                    "freeSpace": free_space,
                    "letter": letter
                })
            bitmask >>= 1
    except Exception:
        pass

    return drives

def get_all_dynamic_storages() -> List[Dict[str, Any]]:
    storages = []
    home = Path.home()

    user_folders = [
        ("folder-pictures", "Folder Pictures", home / "Pictures", "folder", "Folder galeri gambar utama"),
        ("folder-videos", "Folder Videos", home / "Videos", "folder", "Folder koleksi video"),
        ("folder-music", "Folder Music", home / "Music", "folder", "Folder koleksi musik & audio"),
        ("folder-downloads", "Folder Downloads", home / "Downloads", "folder", "Folder unduhan"),
        ("folder-documents", "Folder Documents", home / "Documents", "folder", "Folder dokumen"),
        ("folder-desktop", "Folder Desktop", home / "Desktop", "folder", "Folder desktop laptop"),
    ]

    for f_id, f_name, f_path, f_type, f_desc in user_folders:
        if f_path.exists() and f_path.is_dir():
            free_space = ""
            total_space = ""
            try:
                usage = shutil.disk_usage(str(f_path))
                total_space = format_size(usage.total)
                free_space = format_size(usage.free)
            except Exception:
                pass

            storages.append({
                "id": f_id,
                "name": f_name,
                "path": str(f_path),
                "type": f_type,
                "description": f_desc,
                "totalSpace": total_space,
                "freeSpace": free_space
            })

    win_drives = get_windows_drives()
    storages.extend(win_drives)

    if not win_drives and sys.platform != "win32":
        storages.append({
            "id": "root",
            "name": "Root File System (/)",
            "path": "/",
            "type": "drive",
            "description": "Penyimpanan Utama Linux/Mac",
            "totalSpace": "",
            "freeSpace": ""
        })

    return storages

def resolve_storage_path(storage_id: str, relative_path: str = "/") -> str:
    all_storages = get_all_dynamic_storages()
    matched_storage = None

    for s in all_storages:
        if s["id"] == storage_id:
            matched_storage = s
            break

    if not matched_storage:
        clean_id = storage_id.lower().replace("drive-", "").replace(":", "").strip()
        if len(clean_id) == 1 and clean_id.isalpha():
            drive_letter = clean_id.upper()
            drive_path = f"{drive_letter}:\\"
            if os.path.exists(drive_path):
                matched_storage = {
                    "id": f"drive-{clean_id}",
                    "path": drive_path
                }

    if not matched_storage:
        raise HTTPException(
            status_code=404,
            detail=f"Penyimpanan '{storage_id}' tidak ditemukan di laptop."
        )

    base_dir = Path(matched_storage["path"]).resolve()
    clean_rel = relative_path.lstrip("/\\").replace("/", os.sep).replace("\\", os.sep)
    target = (base_dir / clean_rel).resolve()

    if not str(target).lower().startswith(str(base_dir).lower()):
        raise HTTPException(status_code=403, detail="Akses direktori ditolak")

    return str(target)

@app.get("/api/health")
def health_check(request: Request, x_session_token: Optional[str] = Header(None)):
    token = x_session_token or request.query_params.get("token")
    is_authenticated = False
    if token:
        if token == SERVER_SESSION_TOKEN:
            is_authenticated = True
        elif os.path.exists(SECRETS_FILE):
            try:
                with open(SECRETS_FILE, "r", encoding="utf-8") as f:
                    c = f.read().strip()
                if ":" in c and token == c.split(":", 1)[1].strip():
                    is_authenticated = True
            except Exception:
                pass
    return {
        "status": "connected",
        "message": "Server laptop aktif",
        "hostname": socket.gethostname(),
        "ip": get_local_ip(),
        "platform": sys.platform,
        "requiresAuth": True,
        "authenticated": is_authenticated,
        "time": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    }

class PairRequest(BaseModel):
    otp: str

@app.post("/api/pair")
def pair_device(req: PairRequest):
    global CURRENT_OTP, SERVER_SESSION_TOKEN
    clean_otp = req.otp.strip().upper().replace(" ", "").replace("-", "")

    file_otp = None
    file_token = None
    if os.path.exists(SECRETS_FILE):
        try:
            with open(SECRETS_FILE, "r", encoding="utf-8") as f:
                c = f.read().strip()
            if ":" in c:
                f_o, f_t = c.split(":", 1)
                file_otp = f_o.strip().upper().replace(" ", "").replace("-", "")
                file_token = f_t.strip()
        except Exception:
            pass

    expected = CURRENT_OTP.replace(" ", "").replace("-", "")
    is_valid = (clean_otp == expected) or (file_otp and clean_otp == file_otp)
    if not is_valid:
        raise HTTPException(status_code=401, detail="Kode OTP tidak cocok.")

    active_token = SERVER_SESSION_TOKEN
    if file_token and clean_otp == file_otp:
        active_token = file_token
        SERVER_SESSION_TOKEN = file_token
        CURRENT_OTP = file_otp

    return {
        "success": True,
        "token": active_token,
        "message": "Perangkat berhasil dihubungkan!"
    }

@app.post("/api/otp/regenerate")
def regenerate_otp_endpoint(auth: bool = Depends(verify_token)):
    global CURRENT_OTP, SERVER_SESSION_TOKEN
    CURRENT_OTP, SERVER_SESSION_TOKEN = generate_fresh_secrets()
    broadcast_sync("otp_changed")
    return {
        "success": True,
        "otp": CURRENT_OTP,
        "token": SERVER_SESSION_TOKEN,
        "message": f"Kode OTP baru berhasil di-generate: {CURRENT_OTP}"
    }

@app.get("/api/sync/events")
async def sync_events(request: Request, token: Optional[str] = Query(None)):
    verify_token(request, None, token)
    async def event_generator():
        q: asyncio.Queue = asyncio.Queue()
        SYNC_SUBSCRIBERS.append(q)
        try:
            yield f"event: connected\ndata: {json.dumps({'status': 'connected', 'version': LAST_SYNC_TIMESTAMP})}\n\n"
            while True:
                if await request.is_disconnected():
                    break
                try:
                    data = await asyncio.wait_for(q.get(), timeout=20.0)
                    yield f"event: change\ndata: {json.dumps(data)}\n\n"
                except asyncio.TimeoutError:
                    yield f"event: ping\ndata: {json.dumps({'version': LAST_SYNC_TIMESTAMP})}\n\n"
        finally:
            if q in SYNC_SUBSCRIBERS:
                SYNC_SUBSCRIBERS.remove(q)
    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )

@app.get("/api/sync/version")
def get_sync_version(request: Request, token: Optional[str] = Query(None)):
    verify_token(request, None, token)
    return {"version": LAST_SYNC_TIMESTAMP}

@app.get("/api/storages")
def get_storages(auth: bool = Depends(verify_token)):
    storages = get_all_dynamic_storages()
    return {"data": storages, "count": len(storages)}

@app.get("/api/files")
def get_files(
    storageId: str = Query(...),
    path: str = Query("/"),
    auth: bool = Depends(verify_token)
):
    full_path = resolve_storage_path(storageId, path)

    if not os.path.exists(full_path):
        raise HTTPException(status_code=404, detail="Folder tidak ditemukan di laptop")

    if not os.path.isdir(full_path):
        raise HTTPException(status_code=400, detail="Path bukan merupakan folder")

    storages = get_all_dynamic_storages()
    storage_info = next((s for s in storages if s["id"] == storageId), None)
    base_storage_path = storage_info["path"] if storage_info else full_path

    items = []
    try:
        with os.scandir(full_path) as entries:
            for entry in entries:
                try:
                    name = entry.name
                    if name.startswith("$") or name in ("System Volume Information", "pagefile.sys", "hiberfil.sys", "swapfile.sys"):
                        continue

                    is_dir = entry.is_dir()
                    stat = entry.stat()
                    
                    ext = ""
                    if not is_dir and "." in name:
                        ext = name.rsplit(".", 1)[-1].lower()

                    mime, _ = mimetypes.guess_type(name)
                    if is_dir:
                        mime = "directory"
                    elif not mime:
                        mime = "application/octet-stream"

                    mtime_str = datetime.datetime.fromtimestamp(stat.st_mtime).strftime("%d %b %Y, %H:%M")

                    try:
                        rel = os.path.relpath(entry.path, base_storage_path).replace("\\", "/")
                        rel_path = "/" + rel.lstrip("/")
                    except Exception:
                        rel_path = "/" + name

                    size_bytes = 0
                    formatted_size = ""
                    if is_dir:
                        try:
                            sub_count = len(os.listdir(entry.path))
                            formatted_size = f"{sub_count} item"
                        except Exception:
                            formatted_size = "Folder"
                    else:
                        size_bytes = stat.st_size
                        formatted_size = format_size(size_bytes)

                    items.append({
                        "id": f"{storageId}:{rel_path}",
                        "name": name,
                        "path": rel_path,
                        "isDirectory": is_dir,
                        "size": size_bytes,
                        "formattedSize": formatted_size,
                        "extension": ext,
                        "mimeType": mime,
                        "updatedAt": mtime_str
                    })
                except (PermissionError, FileNotFoundError):
                    continue
    except PermissionError:
        raise HTTPException(status_code=403, detail="Akses ke folder ini ditolak")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    items.sort(key=lambda x: (not x["isDirectory"], x["name"].lower()))
    return {"data": items, "count": len(items)}

@app.get("/api/view")
def view_media(
    request: Request,
    storageId: str = Query(...),
    path: str = Query(...),
    thumb: Optional[bool] = False,
    auth: bool = Depends(verify_token)
):
    if storageId in ("__trash__", "trash"):
        items = load_trash_index()
        found = next((it for it in items if it["id"] == path or it.get("trashedFilePath") == path), None)
        if not found or not os.path.exists(found["trashedFilePath"]):
            raise HTTPException(status_code=404, detail="File tidak ditemukan di Tempat Sampah")
        actual_path = found["trashedFilePath"]
        mime = found.get("mimeType") or mimetypes.guess_type(found["name"])[0] or "application/octet-stream"
        if thumb and (mime or "").startswith("image/"):
            cached = get_or_create_thumbnail(actual_path, 320)
            if cached and os.path.exists(cached):
                return FileResponse(
                    cached,
                    media_type="image/webp",
                    headers={
                        "Cache-Control": "public, max-age=604800",
                        "X-Thumbnail": "true"
                    }
                )
        return FileResponse(
            actual_path,
            media_type=mime,
            headers={
                "Accept-Ranges": "bytes",
                "Cache-Control": "public, max-age=86400"
            }
        )

    full_path = resolve_storage_path(storageId, path)

    if not os.path.exists(full_path) or os.path.isdir(full_path):
        raise HTTPException(status_code=404, detail="File media tidak ditemukan")

    mime, _ = mimetypes.guess_type(full_path)
    content_type = mime or "application/octet-stream"

    if thumb and (content_type or "").startswith("image/"):
        cached = get_or_create_thumbnail(full_path, 800)
        if cached and os.path.exists(cached):
            return FileResponse(
                cached,
                media_type="image/webp",
                headers={
                    "Cache-Control": "public, max-age=604800",
                    "X-Thumbnail": "true"
                }
            )

    return FileResponse(
        full_path,
        media_type=content_type,
        headers={
            "Accept-Ranges": "bytes",
            "Cache-Control": "public, max-age=86400"
        }
    )

@app.get("/api/download")
def download_file(
    storageId: str = Query(...),
    path: str = Query(...),
    auth: bool = Depends(verify_token)
):
    full_path = resolve_storage_path(storageId, path)

    if not os.path.exists(full_path) or os.path.isdir(full_path):
        raise HTTPException(status_code=404, detail="File tidak ditemukan")

    filename = os.path.basename(full_path)
    mime, _ = mimetypes.guess_type(full_path)

    return FileResponse(
        full_path,
        filename=filename,
        media_type=mime or "application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )

class CreateFolderRequest(BaseModel):
    storageId: str
    parentPath: str
    folderName: str

@app.post("/api/folders")
def create_folder(req: CreateFolderRequest, auth: bool = Depends(verify_token)):
    parent_full = resolve_storage_path(req.storageId, req.parentPath)
    clean_name = req.folderName.strip()

    if not clean_name:
        raise HTTPException(status_code=400, detail="Nama folder tidak boleh kosong")

    forbidden_chars = '<>:"/\\|?*'
    if any(c in clean_name for c in forbidden_chars):
        raise HTTPException(status_code=400, detail="Nama folder mengandung karakter yang tidak valid")

    new_dir = os.path.join(parent_full, clean_name)
    if os.path.exists(new_dir):
        raise HTTPException(status_code=400, detail="Folder dengan nama ini sudah ada")

    try:
        os.makedirs(new_dir, exist_ok=False)
        broadcast_sync("create_folder", req.storageId, req.parentPath)
        return {"success": True, "message": f"Folder '{clean_name}' berhasil dibuat"}
    except PermissionError:
        raise HTTPException(status_code=403, detail="Tidak ada izin untuk membuat folder di lokasi ini")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class RenameRequest(BaseModel):
    storageId: str
    path: str
    newName: str

@app.post("/api/rename")
def rename_item(req: RenameRequest, auth: bool = Depends(verify_token)):
    target_path = resolve_storage_path(req.storageId, req.path)
    if not os.path.exists(target_path):
        raise HTTPException(status_code=404, detail="File atau folder tidak ditemukan")

    parent_dir = os.path.dirname(target_path)
    clean_name = req.newName.strip()
    if not clean_name:
        raise HTTPException(status_code=400, detail="Nama baru tidak boleh kosong")

    forbidden_chars = '<>:"/\\|?*'
    if any(c in clean_name for c in forbidden_chars):
        raise HTTPException(status_code=400, detail="Nama mengandung karakter yang tidak valid")

    new_full_path = os.path.join(parent_dir, clean_name)
    if os.path.exists(new_full_path) and os.path.normcase(target_path) != os.path.normcase(new_full_path):
        raise HTTPException(status_code=400, detail="File atau folder dengan nama tersebut sudah ada")

    try:
        os.rename(target_path, new_full_path)
        broadcast_sync("rename", req.storageId, req.path)
        return {"success": True, "message": f"Berhasil diubah menjadi '{clean_name}'"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gagal mengubah nama: {str(e)}")

@app.get("/api/folders/tree")
def get_folder_tree(storageId: str = Query(...), auth: bool = Depends(verify_token)):
    full_path = resolve_storage_path(storageId, "/")
    folders = [{"path": "/", "name": "📁 Root (Folder Utama)"}]

    try:
        for root, dirs, _ in os.walk(full_path):
            rel = os.path.relpath(root, full_path).replace("\\", "/")
            depth = len(rel.split("/")) if rel != "." else 0
            if depth > 4:
                dirs.clear()
                continue

            dirs[:] = [d for d in dirs if not d.startswith("$") and d not in ("System Volume Information", "node_modules", ".git")]

            if rel != ".":
                path_str = "/" + rel
                name = os.path.basename(root)
                indent = "  " * depth
                folders.append({"path": path_str, "name": f"{indent}📁 {name}"})
    except Exception:
        pass

    return {"data": folders}

class MoveFilesRequest(BaseModel):
    storageId: Optional[str] = None
    sourceStorageId: Optional[str] = None
    targetStorageId: Optional[str] = None
    sourcePaths: List[str]
    targetFolderPath: str

@app.post("/api/move")
def move_files(req: MoveFilesRequest, auth: bool = Depends(verify_token)):
    src_storage = req.sourceStorageId or req.storageId
    tgt_storage = req.targetStorageId or src_storage
    target_dir = resolve_storage_path(tgt_storage, req.targetFolderPath)

    if not os.path.exists(target_dir) or not os.path.isdir(target_dir):
        raise HTTPException(status_code=404, detail="Folder tujuan tidak ditemukan")

    moved_count = 0
    errors = []

    for src in req.sourcePaths:
        try:
            src_path = resolve_storage_path(src_storage, src)
            if os.path.exists(src_path):
                filename = os.path.basename(src_path)
                dest_path = os.path.join(target_dir, filename)

                if os.path.exists(dest_path):
                    name_part, ext_part = os.path.splitext(filename)
                    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
                    dest_path = os.path.join(target_dir, f"{name_part}_{timestamp}{ext_part}")

                shutil.move(src_path, dest_path)
                moved_count += 1
        except Exception as e:
            errors.append(f"{src}: {str(e)}")

    if moved_count == 0 and errors:
        raise HTTPException(status_code=500, detail=f"Gagal memindahkan file: {'; '.join(errors)}")

    if moved_count > 0:
        broadcast_sync("move", src_storage, req.targetFolderPath)

    return {
        "success": True,
        "message": f"{moved_count} file berhasil dipindahkan ke folder tujuan",
        "errors": errors
    }

class CopyFilesRequest(BaseModel):
    storageId: Optional[str] = None
    sourceStorageId: Optional[str] = None
    targetStorageId: Optional[str] = None
    sourcePaths: List[str]
    targetFolderPath: str

@app.post("/api/copy")
def copy_files(req: CopyFilesRequest, auth: bool = Depends(verify_token)):
    src_storage = req.sourceStorageId or req.storageId
    tgt_storage = req.targetStorageId or src_storage
    target_dir = resolve_storage_path(tgt_storage, req.targetFolderPath)

    if not os.path.exists(target_dir) or not os.path.isdir(target_dir):
        raise HTTPException(status_code=404, detail="Folder tujuan tidak ditemukan")

    copied_count = 0
    errors = []

    for src in req.sourcePaths:
        try:
            src_path = resolve_storage_path(src_storage, src)
            if os.path.exists(src_path):
                filename = os.path.basename(src_path)
                dest_path = os.path.join(target_dir, filename)

                if os.path.exists(dest_path):
                    name_part, ext_part = os.path.splitext(filename)
                    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
                    dest_path = os.path.join(target_dir, f"{name_part}_copy_{timestamp}{ext_part}")

                if os.path.isdir(src_path):
                    shutil.copytree(src_path, dest_path)
                else:
                    shutil.copy2(src_path, dest_path)
                copied_count += 1
        except Exception as e:
            errors.append(f"{src}: {str(e)}")

    if copied_count == 0 and errors:
        raise HTTPException(status_code=500, detail=f"Gagal menyalin file: {'; '.join(errors)}")

    if copied_count > 0:
        broadcast_sync("copy", tgt_storage, req.targetFolderPath)

    return {
        "success": True,
        "message": f"{copied_count} file berhasil disalin ke folder tujuan",
        "errors": errors
    }

class DeleteFilesRequest(BaseModel):
    storageId: str
    paths: List[str]
    permanent: Optional[bool] = False

@app.delete("/api/files")
def delete_files(req: DeleteFilesRequest, auth: bool = Depends(verify_token)):
    settings = get_settings()
    retention_days = max(1, int(settings.get("trashRetentionDays", 30)))
    now = datetime.datetime.now()
    expires_dt = now + datetime.timedelta(days=retention_days)

    trash_items = load_trash_index()
    processed_count = 0
    errors = []

    for p in req.paths:
        try:
            target_path = resolve_storage_path(req.storageId, p)
            if os.path.exists(target_path):
                if req.permanent:
                    if os.path.isdir(target_path):
                        shutil.rmtree(target_path)
                    else:
                        os.remove(target_path)
                    processed_count += 1
                else:
                    item_id = uuid.uuid4().hex
                    fname = os.path.basename(target_path)
                    trashed_filename = f"{item_id}_{fname}"
                    trashed_path = os.path.join(TRASH_DIR, trashed_filename)

                    is_dir = os.path.isdir(target_path)
                    f_size = 0
                    if not is_dir:
                        try:
                            f_size = os.path.getsize(target_path)
                        except Exception:
                            pass

                    shutil.move(target_path, trashed_path)

                    ext = os.path.splitext(fname)[1].lstrip(".").lower()
                    mime, _ = mimetypes.guess_type(fname)

                    trash_items.append({
                        "id": item_id,
                        "name": fname,
                        "originalStorageId": req.storageId,
                        "originalPath": p,
                        "trashedFilePath": trashed_path,
                        "size": f_size,
                        "formattedSize": format_size(f_size) if not is_dir else "Folder",
                        "extension": ext,
                        "mimeType": mime or ("directory" if is_dir else "application/octet-stream"),
                        "deletedAt": now.isoformat(),
                        "expiresAt": expires_dt.isoformat(),
                        "isDirectory": is_dir
                    })
                    processed_count += 1
        except Exception as e:
            errors.append(f"{p}: {str(e)}")

    if not req.permanent and processed_count > 0:
        save_trash_index(trash_items)

    if processed_count > 0:
        broadcast_sync("delete", req.storageId)

    if processed_count == 0 and errors:
        raise HTTPException(status_code=500, detail=f"Gagal memproses file: {'; '.join(errors)}")

    msg = (
        f"{processed_count} file berhasil dihapus permanen"
        if req.permanent
        else f"{processed_count} file dipindahkan ke Tempat Sampah (sisa simpan {retention_days} hari)"
    )
    return {
        "success": True,
        "message": msg,
        "errors": errors
    }

@app.get("/api/trash")
def get_trash(auth: bool = Depends(verify_token)):
    cleanup_expired_trash()
    items = load_trash_index()
    settings = get_settings()

    res = []
    for it in sorted(items, key=lambda x: x.get("deletedAt", ""), reverse=True):
        rem_text, rem_days = format_remaining_time(it.get("expiresAt", ""))
        is_dir = it.get("isDirectory", False)
        ext = it.get("extension", "").lower()
        is_img = not is_dir and ext in ("jpg", "jpeg", "png", "webp", "gif", "avif", "heic", "svg", "bmp")
        is_vid = not is_dir and ext in ("mp4", "webm", "mkv", "mov", "avi", "m4v")
        is_aud = not is_dir and ext in ("mp3", "wav", "m4a", "aac", "flac", "ogg")
        media_type = "image" if is_img else "video" if is_vid else "audio" if is_aud else "other"
        item_url = f"/api/trash/view?id={it['id']}" if (is_img or is_vid or is_aud) else None

        res.append({
            "id": it["id"],
            "name": it["name"],
            "originalStorageId": it.get("originalStorageId", ""),
            "originalPath": it.get("originalPath", ""),
            "size": it.get("size", 0),
            "formattedSize": it.get("formattedSize", ""),
            "extension": it.get("extension", ""),
            "mimeType": it.get("mimeType", ""),
            "deletedAt": it.get("deletedAt", ""),
            "expiresAt": it.get("expiresAt", ""),
            "remainingText": rem_text,
            "remainingDays": rem_days,
            "isDirectory": is_dir,
            "mediaType": media_type,
            "url": item_url,
            "thumbnailUrl": f"{item_url}&thumb=true" if item_url else None
        })

    return {
        "data": res,
        "count": len(res),
        "retentionDays": settings.get("trashRetentionDays", 30)
    }

@app.get("/api/trash/view")
def view_trash_item(
    request: Request,
    id: str = Query(...),
    token: Optional[str] = Query(None),
    thumb: Optional[bool] = False
):
    verify_token(request, None, token)
    items = load_trash_index()
    found = next((it for it in items if it["id"] == id), None)

    if not found or not os.path.exists(found["trashedFilePath"]):
        raise HTTPException(status_code=404, detail="File tidak ditemukan di Tempat Sampah")

    actual_path = found["trashedFilePath"]
    mime = found.get("mimeType") or mimetypes.guess_type(found["name"])[0] or "application/octet-stream"

    if thumb and (mime or "").startswith("image/"):
        cached = get_or_create_thumbnail(actual_path, 800)
        if cached and os.path.exists(cached):
            return FileResponse(
                cached,
                media_type="image/webp",
                headers={
                    "Cache-Control": "public, max-age=604800",
                    "X-Thumbnail": "true"
                }
            )

    return FileResponse(
        actual_path,
        media_type=mime,
        headers={
            "Accept-Ranges": "bytes",
            "Cache-Control": "public, max-age=86400"
        }
    )

class RenameTrashRequest(BaseModel):
    trashId: str
    newName: str

@app.post("/api/trash/rename")
def rename_trash_item(req: RenameTrashRequest, auth: bool = Depends(verify_token)):
    items = load_trash_index()
    found = next((it for it in items if it["id"] == req.trashId), None)

    if not found:
        raise HTTPException(status_code=404, detail="Item tidak ditemukan di Tempat Sampah")

    clean_name = req.newName.strip()
    if not clean_name:
        raise HTTPException(status_code=400, detail="Nama tidak boleh kosong")

    forbidden_chars = '<>:"/\\|?*'
    if any(c in clean_name for c in forbidden_chars):
        raise HTTPException(status_code=400, detail="Nama mengandung karakter yang tidak valid")

    found["name"] = clean_name
    orig_dir = os.path.dirname(found.get("originalPath", ""))
    found["originalPath"] = os.path.join(orig_dir, clean_name).replace("\\", "/")
    if not found.get("isDirectory") and "." in clean_name:
        found["extension"] = clean_name.rsplit(".", 1)[-1].lower()
    save_trash_index(items)
    broadcast_sync("trash_rename")
    return {"success": True, "message": f"Nama berhasil diubah menjadi '{clean_name}'"}

class TrashActionRequest(BaseModel):
    trashIds: List[str]

@app.post("/api/trash/restore")
def restore_trash(req: TrashActionRequest, auth: bool = Depends(verify_token)):
    items = load_trash_index()
    survived = []
    restored_count = 0
    errors = []

    for it in items:
        if it["id"] in req.trashIds:
            try:
                orig_dir = os.path.dirname(it.get("originalPath", ""))
                dest_rel = os.path.join(orig_dir, it["name"]).replace("\\", "/")
                dest = resolve_storage_path(it["originalStorageId"], dest_rel)
                parent = os.path.dirname(dest)
                if not os.path.exists(parent):
                    os.makedirs(parent, exist_ok=True)

                if os.path.exists(dest):
                    n_part, ext_part = os.path.splitext(it["name"])
                    ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
                    dest = os.path.join(parent, f"{n_part}_pulih_{ts}{ext_part}")

                shutil.move(it["trashedFilePath"], dest)
                restored_count += 1
            except Exception as e:
                errors.append(f"{it['name']}: {str(e)}")
                survived.append(it)
        else:
            survived.append(it)

    save_trash_index(survived)

    if restored_count > 0:
        broadcast_sync("trash_restore")

    if restored_count == 0 and errors:
        raise HTTPException(status_code=500, detail=f"Gagal memulihkan item: {'; '.join(errors)}")

    return {
        "success": True,
        "message": f"{restored_count} item berhasil dipulihkan ke lokasi awal",
        "errors": errors
    }

@app.post("/api/trash/delete")
def delete_trash_permanent(req: TrashActionRequest, auth: bool = Depends(verify_token)):
    items = load_trash_index()
    survived = []
    deleted_count = 0
    errors = []

    for it in items:
        if it["id"] in req.trashIds:
            try:
                fpath = it.get("trashedFilePath")
                if fpath and os.path.exists(fpath):
                    if os.path.isdir(fpath):
                        shutil.rmtree(fpath, ignore_errors=True)
                    else:
                        os.remove(fpath)
                deleted_count += 1
            except Exception as e:
                errors.append(f"{it['name']}: {str(e)}")
        else:
            survived.append(it)

    save_trash_index(survived)

    if deleted_count > 0:
        broadcast_sync("trash_delete")

    return {
        "success": True,
        "message": f"{deleted_count} item dihapus secara permanen",
        "errors": errors
    }

@app.post("/api/trash/empty")
def empty_trash(auth: bool = Depends(verify_token)):
    items = load_trash_index()
    deleted_count = 0
    for it in items:
        try:
            fpath = it.get("trashedFilePath")
            if fpath and os.path.exists(fpath):
                if os.path.isdir(fpath):
                    shutil.rmtree(fpath, ignore_errors=True)
                else:
                    os.remove(fpath)
            deleted_count += 1
        except Exception:
            pass

    save_trash_index([])
    broadcast_sync("trash_empty")
    return {
        "success": True,
        "message": f"Tempat Sampah berhasil dikosongkan ({deleted_count} item terhapus)"
    }

class TrashSettingsRequest(BaseModel):
    retentionDays: int

@app.post("/api/trash/settings")
def update_trash_settings(req: TrashSettingsRequest, auth: bool = Depends(verify_token)):
    val = max(1, min(365, req.retentionDays))
    settings = get_settings()
    settings["trashRetentionDays"] = val
    save_settings(settings)
    return {
        "success": True,
        "message": f"Masa simpan Tempat Sampah diatur ke {val} hari",
        "retentionDays": val
    }

@app.post("/api/upload")
async def upload_files(
    storageId: str = Form(...),
    folderPath: str = Form("/"),
    files: List[UploadFile] = File(...),
    auth: bool = Depends(verify_token)
):
    target_dir = resolve_storage_path(storageId, folderPath)
    if not os.path.exists(target_dir) or not os.path.isdir(target_dir):
        raise HTTPException(status_code=404, detail="Folder tujuan tidak ditemukan")

    saved_files = []
    errors = []

    for f in files:
        if not f.filename:
            continue
        raw_name = os.path.basename(f.filename)
        dest_path = os.path.join(target_dir, raw_name)

        if os.path.exists(dest_path):
            n_part, ext_part = os.path.splitext(raw_name)
            ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
            dest_path = os.path.join(target_dir, f"{n_part}_{ts}{ext_part}")

        try:
            with open(dest_path, "wb") as buffer:
                shutil.copyfileobj(f.file, buffer)
            saved_files.append(os.path.basename(dest_path))
        except Exception as e:
            errors.append(f"{raw_name}: {str(e)}")
        finally:
            await f.close()

    if not saved_files and errors:
        raise HTTPException(status_code=500, detail=f"Gagal mengunggah file: {'; '.join(errors)}")

    if saved_files:
        broadcast_sync("upload", storageId, folderPath)

    return {
        "success": True,
        "message": f"{len(saved_files)} file berhasil diunggah!",
        "uploaded": saved_files,
        "errors": errors
    }

if __name__ == "__main__":
    CURRENT_OTP, SERVER_SESSION_TOKEN = generate_fresh_secrets()
    local_ip = get_local_ip()
    port = 5000

    print("=" * 68)
    print("🚀 SERVER GALERI & MEDIA LAPTOP LOKAL (SECURE SESSION)")
    print("=" * 68)
    print("📡 Status Server    : AKTIF (Sesi OTP Dinamis, Auto-Thumbnail ON)")
    print(f"💻 Alamat IP WiFi   : http://{local_ip}:{port}")
    print(f"🏠 Akses Lokal      : http://localhost:{port}")
    print("=" * 68)
    print(f"🔑 KODE OTP BARU SESI INI : [ {CURRENT_OTP} ]")
    print("=" * 68)
    print("📱 CARA INSTAN HUBUNGKAN HP / ANDROID (CAPACITOR):")
    print(f"   • Tautan Cepat WiFi       : http://{local_ip}:{port}#{CURRENT_OTP}")
    print(f"   • Tautan Cepat Cloudflare : https://<tunnel>.trycloudflare.com#{CURRENT_OTP}")
    print("   (Cukup salin dan tempel link di atas ke aplikasi HP)")
    print("=" * 68)
    print("🌐 Ingin Buka Dari Luar Rumah via Data Seluler (4G/5G)?")
    print("   Jalankan Cloudflare Tunnel gratis di terminal baru:")
    print("   cloudflared tunnel --url http://localhost:5000")
    print("=" * 68)
    print("🔌 Deteksi Storage Aktif:")
    detected = get_all_dynamic_storages()
    for d in detected:
        t_info = f"({d['freeSpace']} bebas)" if d.get('freeSpace') else ""
        print(f"   • [{d['type'].upper()}] {d['name']} -> {d['path']} {t_info}")
    print("=" * 68)
    print("Tekan Ctrl+C untuk mematikan server.")
    print("")

    uvicorn.run(app, host="0.0.0.0", port=port)
