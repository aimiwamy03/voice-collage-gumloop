// The exhibition is over: the live site becomes a read-only living gallery.
// Every visitor sees the same archive, loaded from the repo; nothing can be recorded, remixed, uploaded or deleted.
// To reopen contributions, set closed: false.
const EXHIBIT = { closed: true, dir: 'archive/gumloop-2026-11-19/' };

(function () {
  if (!EXHIBIT.closed) return;
  document.body.classList.add('closed');
  const base = new URL(EXHIBIT.dir, location.href).href;
  let list = null;
  const load = async () => {
    if (list) return list;
    const meta = await (await fetch(base + 'archive.json', { cache: 'no-cache' })).json();
    list = meta.map(m => {
      const file = fileBase(m); // same names the zip used
      return {
        id: m.no, no: m.no, name: m.name || '', at: Date.parse(m.at), mode: m.mode, question: m.question, words: m.words || [],
        langs: m.languages || [], params: m.settings || {}, parentNo: m.after, parentName: m.afterName,
        thumb: base + file + '.jpg', imgUrl: base + file + '.jpg', videoUrl: base + file + '.mp4', video: true,
      };
    });
    return list;
  };
  const blob = async url => { const r = await fetch(url); if (!r.ok) throw new Error(r.status); return r.blob(); };
  // serve the archive instead of this browser's storage
  allWorks = async withBlobs => {
    const l = await load();
    if (!withBlobs) return l.map(w => ({ ...w, img: null }));
    return Promise.all(l.map(async w => ({ ...w, img: await blob(w.imgUrl), video: await blob(w.videoUrl).catch(() => null) })));
  };
  getWork = async id => {
    const w = (await load()).find(x => x.id === id); if (!w) return null;
    const [img, video] = await Promise.all([blob(w.imgUrl), blob(w.videoUrl).catch(() => null)]);
    return { ...w, img, video };
  };
  deleteWork = async () => {};
  archiveFilter = 'all';
  // no contributing: straight into the gallery; the list view and the gallery lead to each other
  const enter = () => openGallery(false);
  $('galClose').onclick = () => { closeGallery(); openArchive(); };
  $('archClose').onclick = () => { $('archive').classList.remove('show'); enter(); };
  $('archWalk').onclick = () => { $('archive').classList.remove('show'); enter(); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setTimeout(() => { if (!$('gallery').classList.contains('show') && !$('archive').classList.contains('show') && !$('relief').classList.contains('show')) enter(); }, 0); });
  enter();
})();
