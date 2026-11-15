import os
import sys
import shutil
import socket
import string
import mimetypes
import datetime
import secrets
from pathlib import Path
from typing import List, Optional, Dict, Any
from pydantic import BaseModel

try:
    from fastapi import FastAPI, HTTPException, Query, Response, Request, Header, Depends
    from fastapi.middleware.cors import CORSMiddleware
    from fastapi.responses import FileResponse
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

def load_or_create_secrets():
    otp = os.environ.get("SERVER_OTP", "").strip().upper()
    if os.path.exists(SECRETS_FILE):
        try:
            with open(SECRETS_FILE, "r", encoding="utf-8") as f:
                parts = f.read().strip().split(":")
                if len(parts) == 2 and len(parts[0]) >= 4 and len(parts[1]) >= 16:
                    saved_otp = otp or parts[0]
                    return saved_otp, parts[1]
        except Exception:
            pass
    new_otp = otp or secrets.token_hex(3).upper()
    new_token = secrets.token_urlsafe(32)
    try:
        with open(SECRETS_FILE, "w", encoding="utf-8") as f:
            f.write(f"{new_otp}:{new_token}")
    except Exception:
        pass
    return new_otp, new_token

CURRENT_OTP, SERVER_SESSION_TOKEN = load_or_create_secrets()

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
    provided = x_session_token or token or request.query_params.get("token")
    if not provided or provided != SERVER_SESSION_TOKEN:
        raise HTTPException(
            status_code=401,
            detail="Akses ditolak. Token otentikasi/OTP tidak valid atau belum dipasangkan."
        )
    return True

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
    is_authenticated = bool(token and token == SERVER_SESSION_TOKEN)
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
    clean_otp = req.otp.strip().upper().replace(" ", "").replace("-", "")
    expected = CURRENT_OTP.replace(" ", "").replace("-", "")
    if clean_otp != expected:
        raise HTTPException(status_code=401, detail="Kode OTP tidak valid.")
    return {
        "success": True,
        "token": SERVER_SESSION_TOKEN,
        "message": "Perangkat berhasil dihubungkan!"
    }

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
    full_path = resolve_storage_path(storageId, path)

    if not os.path.exists(full_path) or os.path.isdir(full_path):
        raise HTTPException(status_code=404, detail="File media tidak ditemukan")

    mime, _ = mimetypes.guess_type(full_path)
    content_type = mime or "application/octet-stream"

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
        return {"success": True, "message": f"Folder '{clean_name}' berhasil dibuat"}
    except PermissionError:
        raise HTTPException(status_code=403, detail="Tidak ada izin untuk membuat folder di lokasi ini")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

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
    storageId: str
    sourcePaths: List[str]
    targetFolderPath: str

@app.post("/api/move")
def move_files(req: MoveFilesRequest, auth: bool = Depends(verify_token)):
    target_dir = resolve_storage_path(req.storageId, req.targetFolderPath)

    if not os.path.exists(target_dir) or not os.path.isdir(target_dir):
        raise HTTPException(status_code=404, detail="Folder tujuan tidak ditemukan")

    moved_count = 0
    errors = []

    for src in req.sourcePaths:
        try:
            src_path = resolve_storage_path(req.storageId, src)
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

    return {
        "success": True,
        "message": f"{moved_count} file berhasil dipindahkan ke folder tujuan",
        "errors": errors
    }

class CopyFilesRequest(BaseModel):
    storageId: str
    sourcePaths: List[str]
    targetFolderPath: str

@app.post("/api/copy")
def copy_files(req: CopyFilesRequest, auth: bool = Depends(verify_token)):
    target_dir = resolve_storage_path(req.storageId, req.targetFolderPath)

    if not os.path.exists(target_dir) or not os.path.isdir(target_dir):
        raise HTTPException(status_code=404, detail="Folder tujuan tidak ditemukan")

    copied_count = 0
    errors = []

    for src in req.sourcePaths:
        try:
            src_path = resolve_storage_path(req.storageId, src)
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

    return {
        "success": True,
        "message": f"{copied_count} file berhasil disalin ke folder tujuan",
        "errors": errors
    }

class DeleteFilesRequest(BaseModel):
    storageId: str
    paths: List[str]

@app.delete("/api/files")
def delete_files(req: DeleteFilesRequest, auth: bool = Depends(verify_token)):
    deleted_count = 0
    errors = []

    for p in req.paths:
        try:
            target_path = resolve_storage_path(req.storageId, p)
            if os.path.exists(target_path):
                if os.path.isdir(target_path):
                    shutil.rmtree(target_path)
                else:
                    os.remove(target_path)
                deleted_count += 1
        except Exception as e:
            errors.append(f"{p}: {str(e)}")

    if deleted_count == 0 and errors:
        raise HTTPException(status_code=500, detail=f"Gagal menghapus file: {'; '.join(errors)}")

    return {
        "success": True,
        "message": f"{deleted_count} file berhasil dihapus",
        "errors": errors
    }

if __name__ == "__main__":
    local_ip = get_local_ip()
    port = 5000

    print("=" * 68)
    print("🚀 SERVER GALERI & MEDIA LAPTOP LOKAL (SECURE SESSION)")
    print("=" * 68)
    print(f"📡 Status Server    : AKTIF")
    print(f"💻 Alamat IP WiFi   : http://{local_ip}:{port}")
    print(f"🏠 Akses Lokal      : http://localhost:{port}")
    print("=" * 68)
    print(f"🔑 KODE OTP / PAIRING : [ {CURRENT_OTP} ]")
    print("=" * 68)
    print("📱 Hubungkan HP / Android (Capacitor / Mobile Data / WiFi):")
    print("   1. Masukkan URL server di aplikasi HP.")
    print(f"   2. Masukkan Kode OTP di atas: {CURRENT_OTP}")
    print("   3. Setelah terpasang, sesi aman tersimpan tanpa perlu login/db.")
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
