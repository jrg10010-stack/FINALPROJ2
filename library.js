function renderPostCard(post, container) {
  const card = document.createElement('article');
  card.className = 'library-card';

  const img = document.createElement('img');
  img.src = post.image;
  img.alt = `Poster by ${post.name}`;

  const creator = document.createElement('p');
  creator.textContent = post.name;

  card.appendChild(img);
  card.appendChild(creator);
  container.appendChild(card);
}

async function initLibraryPage() {
  const feedEl = document.getElementById('library-feed');
  if (!feedEl) return;

  feedEl.innerHTML = '<p>Loading library...</p>';

  try {
    const res = await fetch('/posts');
    const data = await res.json();
    const posts = Array.isArray(data.posts) ? data.posts : [];

    feedEl.innerHTML = '';

    if (posts.length === 0) {
      feedEl.innerHTML = '<p>No posters published yet.</p>';
      return;
    }

    // Show newest first if you like, or keep chronological order
    posts.forEach((post) => renderPostCard(post, feedEl));
  } catch (err) {
    console.error('Failed to load library posts:', err);
    feedEl.innerHTML = '<p>Could not load library.</p>';
  }
}

initLibraryPage();