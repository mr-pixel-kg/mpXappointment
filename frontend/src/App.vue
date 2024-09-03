<template>
  <router-view/>
  <footer>
    <a href="https://mr-pixel.de/impressum/" target="_blank">Impressum</a> |
    <a href="https://mr-pixel.de/datenschutz/" target="_blank">Datenschutz</a>
  </footer>
</template>



<style>
@import url('https://fonts.googleapis.com/css2?family=Alexandria:wght@100..900&display=swap');

#app {
  font-family: Alexandria, Arial, sans-serif;
  text-align: left;
  color: #2c3e50;

  justify-content: center;
  align-items: center;
  display: flex;
}

footer {
  position: absolute;
  bottom: 0;
  text-align: center;
  width: 100%;
  padding: 10px 0;
  font-size: 14px;
}

footer a {
  color: #2c3e50;
  text-decoration: none;
}

footer a:hover {
  text-decoration: underline;
}
</style>
