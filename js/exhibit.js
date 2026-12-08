// After the exhibition: the live site keeps the whole playable interface (cards, shuffling, painting),
// and the gallery shows the night's archive (loaded from the repo) to every visitor, plus whatever they make
// themselves, which stays only in their own browser. Words need the visitor's own Deepgram key; nothing is uploaded.
const EXHIBIT = { archive: true, dir: 'archive/gumloop-2026-11-19/', idBase: 100000 };

(function () {
  if (!EXHIBIT.archive) return;
  document.body.classList.add('archived');
  if (window.SHARE) SHARE.url = ''; // no uploads from the public site (the take-home QR stays off)
  // visitors' own pieces are numbered after the night's
  const NEXT = 53;
  if (collageNo < NEXT) { collageNo = NEXT; try { localStorage.setItem('vc_no', String(NEXT)); } catch (e) {} $('noLabel').textContent = 'No. ' + pad3(collageNo); }

  const base = new URL(EXHIBIT.dir, location.href).href;
  const isArchived = id => typeof id === 'number' && id >= EXHIBIT.idBase;
  let list = null;
  const load = async () => {
    if (list) return list;
    try {
      const meta = await (await fetch(base + 'archive.json', { cache: 'no-cache' })).json();
      list = meta.map(m => {
        const file = fileBase(m); // the same names the zip used
        return {
          id: EXHIBIT.idBase + m.no, no: m.no, name: m.name || '', at: Date.parse(m.at), mode: m.mode, question: m.question, words: m.words || [],
          langs: m.languages || [], params: m.settings || {}, parentNo: m.after, parentName: m.afterName, archived: true,
          thumb: base + file + '.jpg', imgUrl: base + file + '.jpg', videoUrl: base + file + '.mp4', video: true,
        };
      });
    } catch (e) { console.warn('archive unavailable', e); list = []; }
    return list;
  };
  const blob = async url => { const r = await fetch(url); if (!r.ok) throw new Error(r.status); return r.blob(); };

  const localAll = allWorks, localGet = getWork, localDelete = deleteWork;
  allWorks = async withBlobs => {
    const a = await load(); let mine = []; try { mine = await localAll(withBlobs); } catch (e) {}
    const seen = new Set(a.map(w => w.no + '|' + (w.name || '').toLowerCase()));
    mine = mine.filter(w => !seen.has(w.no + '|' + (w.name || '').toLowerCase())); // the show laptop still has the night's pieces locally: don't count them twice
    const arch = withBlobs ? await Promise.all(a.map(async w => ({ ...w, img: await blob(w.imgUrl), video: await blob(w.videoUrl).catch(() => null) }))) : a.map(w => ({ ...w, img: null }));
    return [...arch, ...mine];
  };
  getWork = async id => {
    if (!isArchived(id)) return localGet(id);
    const w = (await load()).find(x => x.id === id); if (!w) return null;
    const [img, video] = await Promise.all([blob(w.imgUrl), blob(w.videoUrl).catch(() => null)]);
    return { ...w, img, video };
  };
  deleteWork = async id => { if (!isArchived(id)) return localDelete(id); };
  // the night's pieces can be remixed, downloaded and viewed, but not deleted
  const show = showGalCard;
  showGalCard = async w => { await show(w); $('galDelete').style.display = isArchived(w.id) ? 'none' : ''; };
  const detail = openDetail;
  openDetail = async id => { await detail(id); if (isArchived(id)) $('detDelete').style.display = 'none'; };
  archiveFilter = 'all';
  // ?embed=gallery — used when the gallery is shown inside rienespecial.com: straight into the hall, minimal chrome
  if (new URLSearchParams(location.search).get('embed') === 'gallery') {
    document.body.classList.add('embedded');
    try { if (window.self !== window.top) document.body.classList.add('framed'); } catch (err) { document.body.classList.add('framed'); } // inside another page
    openGallery(false);
  }
  allWorks().then(l => { if (l.length) $('navGalleryNote').textContent = `${l.length} pieces by everyone who took part`; }).catch(() => {});
})();
