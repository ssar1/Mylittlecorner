fetch('/api/geo')
  .then(response => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  })
  .then(({ country, state }) => console.log({ country, state }))
  .catch(error => console.error('Geo check failed:', error));
