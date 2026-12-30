/* before the first paint: the saved theme of this device */
try { if (localStorage.getItem('popperzin-theme') === 'dark') { document.documentElement.setAttribute('data-theme', 'dark'); document.querySelector('meta[name="theme-color"]').content = '#090a09'; } } catch (e) { /* white it is */ }
