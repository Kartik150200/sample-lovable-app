import { useState } from 'react'
import { supabase } from '../lib/supabase'

interface UploadedFile {
  name: string
  url: string
  size: number
}

interface Props {
  userId: string
}

export default function FileUpload({ userId }: Props) {
  const [files, setFiles] = useState<UploadedFile[]>([])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const uploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    setError(null)

    try {
      const filePath = `${userId}/${Date.now()}-${file.name}`

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from('user-uploads')
        .upload(filePath, file, { upsert: true })

      if (uploadError) throw uploadError

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('user-uploads')
        .getPublicUrl(filePath)

      // Save metadata to DB
      await supabase
        .from('user_files')
        .insert({
          user_id: userId,
          file_name: file.name,
          file_path: filePath,
          file_size: file.size,
          public_url: publicUrl,
        })

      setFiles(prev => [...prev, { name: file.name, url: publicUrl, size: file.size }])
    } catch (err: any) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  const deleteFile = async (filePath: string, fileName: string) => {
    try {
      // Delete from storage
      const { error: storageError } = await supabase.storage
        .from('user-uploads')
        .remove([filePath])

      if (storageError) throw storageError

      // Delete from DB
      await supabase
        .from('user_files')
        .delete()
        .eq('user_id', userId)
        .eq('file_name', fileName)

      setFiles(prev => prev.filter(f => f.name !== fileName))
    } catch (err: any) {
      setError(err.message)
    }
  }

  const downloadFile = async (filePath: string) => {
    const { data, error } = await supabase.storage
      .from('user-uploads')
      .download(filePath)

    if (error) throw error

    const url = URL.createObjectURL(data)
    const a = document.createElement('a')
    a.href = url
    a.download = filePath.split('/').pop() ?? 'download'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="file-upload">
      <h2>Files</h2>
      {error && <p className="error">{error}</p>}
      <input type="file" onChange={uploadFile} disabled={uploading} />
      {uploading && <p>Uploading...</p>}
      <ul>
        {files.map(f => (
          <li key={f.name}>
            <a href={f.url} target="_blank" rel="noreferrer">{f.name}</a>
            <span>{(f.size / 1024).toFixed(1)} KB</span>
            <button onClick={() => deleteFile(`${userId}/${f.name}`, f.name)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  )
}
