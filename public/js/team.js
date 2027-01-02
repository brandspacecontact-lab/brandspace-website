// People the team chose to show. The section stays hidden when there are none.
const box = document.querySelector('[data-people]');
try {
  const { people } = await (await fetch('/api/team')).json();
  if (box && people?.length) {
    for (const p of people) {
      const li = document.createElement('li'), img = document.createElement('img'), name = document.createElement('h3'), role = document.createElement('p');
      Object.assign(img, { src: '/api/team/photo?id=' + p.id, alt: '', width: 160, height: 160, loading: 'lazy' }); name.textContent = p.name; role.textContent = p.role;
      li.append(img, name, role); box.querySelector('ul').append(li);
    }
    box.hidden = false;
  }
} catch {}
