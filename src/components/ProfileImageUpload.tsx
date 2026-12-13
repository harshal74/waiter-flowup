import React, { useRef, useState } from 'react';
import { Upload, X, Link as LinkIcon, Loader2, User, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../lib/api';

interface ProfileImageUploadProps {
  /** Current profile image URL */
  value: string;
  /** Called with the new URL after a successful upload */
  onChange: (url: string) => void;
  /** Authenticated staff member's own ID — used for the R2 object key */
  staffId?: string;
}

/**
 * Staff profile image upload (dark theme, waiter frontend conventions).
 *
 * Uploads to POST /api/upload/staff with imageType="staff".
 * The backend derives restaurantId and staffId from the staff JWT —
 * staff can only ever upload into their own profile namespace.
 *
 * Manual URL entry is preserved as a fallback for external URLs.
 * Saving the profile remains a SEPARATE operation (Save Changes button).
 */
export function ProfileImageUpload({ value, onChange, staffId }: ProfileImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const [previewError, setPreviewError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || uploading) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File is too large. Maximum allowed size is 5 MB.');
      return;
    }

    // Capture the current URL before it is overwritten — needed for R2 cleanup
    const previousUrl = value;

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      fd.append('imageType', 'staff');
      if (staffId) fd.append('entityId', staffId);

      const res = await API.post('/upload/staff', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data?.url) {
        // Delete the previous R2 profile image now that the new one is ready.
        if (previousUrl) {
          API.delete('/upload/staff', { data: { url: previousUrl } }).catch(() => {});
        }
        setPreviewError(false);
        onChange(res.data.url);
        toast.success('Image replaced — press Save Changes to apply');
      } else {
        toast.error('Upload succeeded but no URL was returned.');
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Image upload failed. Please try again.';
      toast.error(msg);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const applyManualUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      toast.error('Enter an image URL first.');
      return;
    }
    setPreviewError(false);
    onChange(trimmed);
    setUrlDraft('');
    setShowUrlInput(false);
    toast.success('Image URL set');
  };

  return (
    <div className="space-y-3">
      <label className="label">Profile Image</label>

      {/* Preview + controls */}
      <div className="flex items-center gap-4">
        <div className="w-20 h-20 rounded-2xl overflow-hidden bg-primary-500/20 border border-white/10 flex items-center justify-center shrink-0">
          {value && !previewError
            ? <img
                src={value}
                alt="Preview"
                className="w-full h-full object-cover"
                onError={() => setPreviewError(true)}
              />
            : value && previewError
            ? <AlertCircle className="w-8 h-8 text-red-400" />
            : <User className="w-8 h-8 text-primary-400" />
          }
        </div>

        <div className="flex-1 space-y-2">
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="btn-primary text-xs py-2 px-4 disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            {uploading
              ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Uploading…</>
              : <><Upload className="w-3.5 h-3.5" /> {value ? 'Replace' : 'Upload'}</>
            }
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileSelect}
            className="hidden"
            disabled={uploading}
          />

          <div className="flex items-center gap-3 flex-wrap">
            {value && (
              <button
                type="button"
                onClick={() => {
                  API.delete('/upload/staff', { data: { url: value } }).catch(() => {});
                  setPreviewError(false);
                  onChange('');
                  toast.success('Image removed');
                }}
                className="text-xs text-red-400 hover:underline inline-flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" /> Remove
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowUrlInput(!showUrlInput)}
              className="text-xs text-gray-400 hover:underline inline-flex items-center gap-1"
            >
              <LinkIcon className="w-3.5 h-3.5" /> Use image URL instead
            </button>
          </div>
        </div>
      </div>

      {/* Manual URL fallback */}
      {showUrlInput && (
        <div className="flex gap-2">
          <input
            type="url"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            className="input"
            placeholder="https://example.com/photo.jpg"
          />
          <button type="button" onClick={applyManualUrl} className="btn-primary text-xs shrink-0 py-2 px-4">
            Set
          </button>
        </div>
      )}

      <p className="text-xs text-gray-500">
        JPEG, PNG, WebP or GIF · max 5 MB · converted to WebP automatically.
        Animated GIFs are saved as a static first-frame image.
        Press <strong>Save Changes</strong> to apply the new image to your profile.
      </p>
      {previewError && value && (
        <p className="text-xs text-red-400">
          Preview failed to load — the URL may be broken. Replace or remove the image.
        </p>
      )}
    </div>
  );
}

export default ProfileImageUpload;
