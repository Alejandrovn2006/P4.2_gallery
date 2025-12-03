// Galería responsiva y modal con navegación
let galleryImages = [];
let currentIndex = -1;

async function loadImages() {
  try {
    const response = await fetch('output-adv/images.json');
    const data = await response.json();
    return data.images || [];
  } catch (err) {
    console.error('No se pudo cargar output-adv/images.json:', err);
    return [];
  }
}

function buildSrcsets(image) {
  // ordenar variantes por width asc
  const sorted = [...image.variants].sort((a,b)=>a.width-b.width);
  const webp = sorted.map(v=>`output-adv/${v.webp} ${v.width}w`).join(', ');
  const fallback = sorted.map(v=>`output-adv/${v.fallback} ${v.width}w`).join(', ');
  return { webp, fallback, sorted };
}

function createCard(image, index){
  // Usar el template definido en index.html para asegurar estructura <picture>
  const tpl = document.getElementById('cardTemplate');
  const clone = tpl.content.firstElementChild.cloneNode(true);
  clone.dataset.index = index;

  const { webp, fallback, sorted } = buildSrcsets(image);

  // configurar <source> y <img> dentro del template (DOM, no innerHTML)
  const sourceEl = clone.querySelector('source');
  const imgEl = clone.querySelector('img');
  sourceEl.setAttribute('type','image/webp');
  sourceEl.setAttribute('srcset', webp);
  sourceEl.setAttribute('sizes', '(max-width:600px) 100vw, (max-width:1200px) 50vw, 33vw');

  imgEl.classList.add('thumb');
  imgEl.loading = 'lazy';
  imgEl.src = `output-adv/${sorted[0].fallback}`;
  imgEl.setAttribute('srcset', fallback);
  imgEl.setAttribute('sizes', '(max-width:600px) 100vw, (max-width:1200px) 50vw, 33vw');
  imgEl.alt = image.description || image.original;

  const titleEl = clone.querySelector('.title');
  const subEl = clone.querySelector('.subtitle');
  titleEl.textContent = image.description || image.original;
  subEl.textContent = image.original;

  // eventos
  clone.addEventListener('click', ()=> openModal(index));
  clone.addEventListener('keypress', (e)=>{ if(e.key==='Enter') openModal(index); });

  return clone;
}

function showModalImage(index){
  const image = galleryImages[index];
  if(!image) return;

  const modal = document.getElementById('modal');
  const pic = document.getElementById('modalPicture');
  const caption = document.getElementById('modalCaption');

  const { webp, fallback, sorted } = buildSrcsets(image);

  // elegir mejor disponible para src fallback: la de mayor width
  const best = sorted[sorted.length-1];

  // construir elementos DOM para picture
  pic.innerHTML = '';
  const sourceEl = document.createElement('source');
  sourceEl.type = 'image/webp';
  sourceEl.srcset = webp;
  pic.appendChild(sourceEl);

  const imgEl = document.createElement('img');
  imgEl.src = `output-adv/${best.fallback}`;
  imgEl.setAttribute('srcset', fallback);
  imgEl.alt = image.description || image.original;
  pic.appendChild(imgEl);

  caption.textContent = image.description || image.original;
  modal.setAttribute('aria-hidden','false');
  currentIndex = index;
  // focus close button for accessibility
  document.getElementById('modalClose').focus();
}

function openModal(index){
  showModalImage(index);
}

function closeModal(){
  const modal = document.getElementById('modal');
  modal.setAttribute('aria-hidden','true');
  document.getElementById('modalPicture').innerHTML = '';
  currentIndex = -1;
}

function showPrev(){
  if(currentIndex <= 0) return;
  showModalImage(currentIndex - 1);
}

function showNext(){
  if(currentIndex >= galleryImages.length - 1) return;
  showModalImage(currentIndex + 1);
}

async function initGallery(){
  const gallery = document.getElementById('gallery');
  const images = await loadImages();
  galleryImages = images;

  if(images.length === 0){
    gallery.innerHTML = '<p style="padding:16px;color:#9fb6c9">No hay imágenes en `output-adv/`. Ejecuta `node adv_img_resize.js` para generarlas.</p>';
    return;
  }

  images.forEach((img, idx)=>{
    const card = createCard(img, idx);
    gallery.appendChild(card);
  });

  // Event listeners modal
  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalPrev').addEventListener('click', showPrev);
  document.getElementById('modalNext').addEventListener('click', showNext);
  document.getElementById('modal').addEventListener('click', (e)=>{ if(e.target.id==='modal') closeModal(); });

  // keyboard
  document.addEventListener('keydown',(e)=>{
    const modalOpen = document.getElementById('modal').getAttribute('aria-hidden') === 'false';
    if(!modalOpen) return;
    if(e.key === 'Escape') closeModal();
    if(e.key === 'ArrowLeft') showPrev();
    if(e.key === 'ArrowRight') showNext();
  });
}

document.addEventListener('DOMContentLoaded', initGallery);
