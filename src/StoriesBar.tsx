import { useEffect, useState } from 'react'
import { Plus, X, Play } from 'lucide-react'
import { supabase } from './lib/supabase'

type Story = {
  id: string
  user_id: string
  media_path: string
  media_type: 'image' | 'video'
  caption: string
  created_at: string
  expires_at: string
  profiles: { username: string; display_name: string; avatar_url: string | null } | null
}

export default function StoriesBar({ onCreate }: { onCreate: () => void }) {
  const [stories, setStories] = useState<Story[]>([])
  const [active, setActive] = useState<Story | null>(null)

  useEffect(() => {
    let alive = true
    const loadStories = async () => {
      const { data, error } = await supabase
        .from('stories')
        .select('id,user_id,media_path,media_type,caption,created_at,expires_at,profiles(username,display_name,avatar_url)')
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(30)
      if (!error && alive) setStories((data ?? []) as unknown as Story[])
    }
    void loadStories()
    const channel = supabase.channel('storm-live-stories')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stories' }, () => { void loadStories() })
      .subscribe()
    return () => {
      alive = false
      void supabase.removeChannel(channel)
    }
  }, [])

  const publicUrl = (path: string) => supabase.storage.from('story-media').getPublicUrl(path).data.publicUrl
  const activeUrl = active ? publicUrl(active.media_path) : ''

  return (
    <section className="stories-section">
      <div className="section-heading">
        <div><h2>À la une</h2><p>Les Stories des créateurs Storm</p></div>
        <span className="stories-live-label">24 H</span>
      </div>
      <div className="stories">
        <button className="story add-story" onClick={onCreate}>
          <span className="story-ring add-ring"><Plus size={22} /></span><span>Ta story</span>
        </button>
        {stories.map(story => (
          <button className="story" key={story.id} onClick={() => setActive(story)}>
            <span className="story-ring story-live-ring">
              {story.profiles?.avatar_url
                ? <img src={story.profiles.avatar_url} alt="" />
                : <span className="story-avatar-fallback">{(story.profiles?.display_name || story.profiles?.username || 'S').slice(0,1).toUpperCase()}</span>}
            </span>
            <span>{story.profiles?.display_name || story.profiles?.username || 'Créateur'}</span>
          </button>
        ))}
        {stories.length === 0 && <p className="stories-empty">Les nouvelles Stories apparaîtront ici.</p>}
      </div>
      {active && (
        <div className="story-viewer-backdrop" role="dialog" aria-modal="true" aria-label="Visionneuse de Story" onClick={() => setActive(null)}>
          <div className="story-viewer" onClick={event => event.stopPropagation()}>
            <div className="story-viewer-progress"><span /></div>
            <header>
              <strong>{active.profiles?.display_name || active.profiles?.username || 'Créateur Storm'}</strong>
              <button onClick={() => setActive(null)} aria-label="Fermer"><X size={22} /></button>
            </header>
            {active.media_type === 'video'
              ? <video src={activeUrl} controls autoPlay playsInline />
              : <img src={activeUrl} alt="Story" />}
            {active.caption && <p>{active.caption}</p>}
            <span className="story-viewer-time"><Play size={12} /> Story · disparaît après 24 h</span>
          </div>
        </div>
      )}
    </section>
  )
}
