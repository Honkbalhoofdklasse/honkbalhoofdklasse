type Props = { label: string; uploading: boolean; onFile: (f: File) => void }

export default function UploadButton({ label, uploading, onFile }: Props) {
  return (
    <label className="bh-button quiet small" aria-busy={uploading}>
      {uploading ? 'Bezig' : label}
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        disabled={uploading}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onFile(file)
          e.target.value = ''
        }}
      />
    </label>
  )
}
