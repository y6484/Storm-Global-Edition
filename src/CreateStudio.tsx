import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, ImagePlus, Video, BookOpen, FileText, Hash, X,
  UploadCloud, Eye, CheckCircle2, Sparkles
} from 'lucide-react'

type CreateStudioProps = {
  onBack: () => void
  onNotice: (message: string) => void
}

type ContentType = 'video' | 'image' | 'manga'

export default function CreateStudio({ onBack, onNotice }: CreateStudioProps) {
  const [type, setType] = useState<ContentType>('video')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [caption, setCaption] = useState('')
  const [tags, setTags] = useState('')
  const [visibility, setVisibility] = useState('public')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!file) {
      setPreview('')
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const accept = type === 'video' ? 'video/*' : type === 'image' ? 'image/*' : 'application/pdf,image/*'
  const chooseFile = () => inputRef.current?.click()

  const changeType = (next: ContentType) => {
    setType(next)
    setFile(null)
  }

  const handleFile = (selected?: File) => {
    if (!selected) return
    const valid = type === 'video' ? selected.type.startsWith('video/')
      : type === 'image' ? selected.type.startsWith('image/')
      : selected.type === 'application/pdf' || selected.type.startsWith('image/')
    if (!valid) {
      onNotice(type === 'manga' ? 'Choisis un fichier PDF ou une image.' : type === 'video' ? 'Choisis une vidéo.' : 'Choisis une image.')
      return
    }
    setFile(selected)
  }

  const preparePost = () => {
    if (!file) {
      onNotice('Ajoute d’abord un fichier à ta publication.')
      return
    }
    onNotice('Ton contenu est prêt en aperçu. La publication en ligne sera activée après connexion au serveur.')
  }

  return (
    <section className="create-studio">
      <div className="create-studio-heading">
        <button className="create-back" onClick={onBack} aria-label="Retour"><ArrowLeft size={18} /></button>
        <div>
          <div className="create-eyebrow"><Sparkles size={13} /> STORM CREATOR</div>
          <h1>Créer une publication</h1>
          <p>Donne vie à tes idées et partage-les avec la communauté.</p>
        </div>
      </div>

      <div className="create-layout">
        <div className="create-main-card">
          <div className="create-step-title"><span>01</span><div><b>Choisis ton format</b><small>Quel contenu veux-tu partager ?</small></div></div>
          <div className="create-type-grid">
            <button className={type === 'video' ? 'create-type selected' : 'create-type'} onClick={() => changeType('video')}>
              <span className="create-type-icon"><Video size={21} /></span><b>Vidéo</b><small>Clips et animations</small>
            </button>
            <button className={type === 'image' ? 'create-type selected' : 'create-type'} onClick={() => changeType('image')}>
              <span className="create-type-icon"><ImagePlus size={21} /></span><b>Image & dessin</b><small>Illustrations et fanarts</small>
            </button>
            <button className={type === 'manga' ? 'create-type selected' : 'create-type'} onClick={() => changeType('manga')}>
              <span className="create-type-icon"><BookOpen size={21} /></span><b>Manga</b><small>Chapitre ou couverture PDF</small>
            </button>
          </div>

          <div className="create-step-title upload-step"><span>02</span><div><b>Ajoute ton contenu</b><small>{type === 'video' ? 'Sélectionne une vidéo depuis ton appareil.' : type === 'image' ? 'Sélectionne une image ou un dessin.' : 'Importe un chapitre PDF ou une couverture.'}</small></div></div>
          <input ref={inputRef} className="create-file-input" type="file" accept={accept} onChange={event => handleFile(event.target.files?.[0])} />
          {file ? (
            <div className="create-file-selected">
              <div className="create-file-icon">{type === 'video' ? <Video size={22} /> : type === 'manga' ? <BookOpen size={22} /> : <ImagePlus size={22} />}</div>
              <div className="create-file-info"><b>{file.name}</b><small>{(file.size / 1024 / 1024).toFixed(1)} Mo · Fichier sélectionné</small></div>
              <button className="create-remove-file" onClick={() => setFile(null)} aria-label="Retirer le fichier"><X size={17} /></button>
            </div>
          ) : (
            <button className="create-dropzone" onClick={chooseFile}>
              <span className="upload-cloud"><UploadCloud size={25} /></span>
              <b>Appuie pour importer ton fichier</b>
              <small>{type === 'video' ? 'Formats vidéo pris en charge par ton appareil' : type === 'manga' ? 'PDF ou image · Sélection depuis ton téléphone' : 'JPG, PNG et autres formats image'}</small>
              <span className="choose-file-button">Choisir un fichier</span>
            </button>
          )}

          <div className="create-step-title details-step"><span>03</span><div><b>Présente ta création</b><small>Ajoute quelques détails pour la communauté.</small></div></div>
          <label className="create-field-label" htmlFor="storm-caption">Description</label>
          <textarea id="storm-caption" className="create-caption" value={caption} onChange={event => setCaption(event.target.value)} placeholder="Raconte-nous ce que tu as créé..." rows={4} maxLength={500} />
          <div className="create-field-footer"><span>Une bonne description aide les autres à découvrir ton travail.</span><span>{caption.length}/500</span></div>
          <label className="create-field-label tags-label" htmlFor="storm-tags"><Hash size={14} /> Hashtags</label>
          <input id="storm-tags" className="create-tags-input" value={tags} onChange={event => setTags(event.target.value)} placeholder="manga, dessin, animation..." />
          <label className="create-field-label visibility-label" htmlFor="storm-visibility">Qui peut voir cette publication ?</label>
          <select id="storm-visibility" className="create-visibility" value={visibility} onChange={event => setVisibility(event.target.value)}>
            <option value="public">Tout le monde</option>
            <option value="followers">Mes abonnés</option>
            <option value="private">Moi uniquement</option>
          </select>
          <button className="prepare-publication" onClick={preparePost} disabled={!file}><Sparkles size={17} /> Préparer la publication</button>
          <p className="create-privacy-note"><CheckCircle2 size={14} /> Tu gardes le contrôle sur ce que tu partages.</p>
        </div>

        <aside className="create-preview-card">
          <div className="preview-card-heading"><span><Eye size={16} /> Aperçu</span><small>APERÇU LOCAL</small></div>
          <div className="create-preview">
            {preview ? (
              type === 'video' ? <video src={preview} controls playsInline /> : type === 'image' || file?.type.startsWith('image/') ? <img src={preview} alt="Aperçu de la création" /> : <div className="pdf-preview"><FileText size={42} /><b>{file?.name}</b><small>Document manga prêt à être ajouté</small></div>
            ) : (
              <div className="preview-placeholder"><span><ImagePlus size={27} /></span><b>Ton contenu apparaîtra ici</b><small>Importe un fichier pour voir l’aperçu.</small></div>
            )}
          </div>
          <div className="preview-caption"><div className="preview-avatar">S</div><div><b>Ton profil créateur</b><small>{visibility === 'public' ? 'Publication publique' : visibility === 'followers' ? 'Visible par tes abonnés' : 'Visible uniquement par toi'}</small></div></div>
          <p className="preview-description">{caption || 'Ta description apparaîtra ici après avoir été saisie.'}</p>
          {tags.trim() && <div className="preview-tags">{tags.split(',').map(tag => tag.trim()).filter(Boolean).slice(0, 5).map(tag => <span key={tag}>#{tag.replace(/^#/, '')}</span>)}</div>}
          <div className="preview-placeholder-note">L’aperçu reste sur cet appareil. Aucun fichier n’est envoyé pour le moment.</div>
        </aside>
      </div>
    </section>
  )
}
