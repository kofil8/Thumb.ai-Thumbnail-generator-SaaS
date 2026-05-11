from imagekitio import ImageKit
from config import IMAGEKIT_PRIVATE_KEY

imagekit = ImageKit(private_key=IMAGEKIT_PRIVATE_KEY)

def upload_file(files_bytes: bytes, file_name: str, folder: str, content_type: str = "image/png") -> str:

    """Uploads a file to ImageKit and returns the URL of the uploaded file."""
    try:
        response = imagekit.files.upload(
            file=files_bytes,
            file_name=file_name,
            folder=folder,
            is_private_file=False,
            use_unique_file_name=True,
        )
        if not response.url:
            raise ValueError("ImageKit upload did not return a URL")
        return response.url
    
    except Exception as e:
        print(f"Error occurred while uploading file: {e}")
        raise

def get_variants(base_url: str | None) -> dict | None:
    """Returns 3 sizes variants URLs using imagekit transformations."""
    if not base_url:
        return None

    try:
        # Standard ImageKit transformation syntax is ?tr=w-1280,h-720
        return {
            "youtube": f"{base_url}?tr=w-1280,h-720,c-at_max,fo-auto",
            "shorts": f"{base_url}?tr=w-1080,h-1920,c-at_max,fo-auto",
            "square": f"{base_url}?tr=w-1080,h-1080,c-at_max,fo-auto",
        }
    except Exception as e:
        print(f"Error generating variants: {e}")
        return None