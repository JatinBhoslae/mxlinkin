// QA remediation (uploadCompanyImage): company image upload and preview.
export async function uploadCompanyImage(file: File): Promise<string> {
  if (!['image/jpeg','image/png','image/gif','image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) throw new Error('Choose a JPG, PNG, GIF or WebP image under 5MB.')
  const form = new FormData(); form.append('file', file)
  const res = await fetch('/api/upload', { method: 'POST', body: form }); const data = await res.json()
  if (!res.ok || typeof data.url !== 'string') throw new Error(data.error || 'Image upload failed')
  return data.url
}
