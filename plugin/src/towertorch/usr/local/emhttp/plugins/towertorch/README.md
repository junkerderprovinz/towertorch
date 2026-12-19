**TowerTorch**

TowerTorch gives your server's web interface a beautiful new look. Unraid looks far nicer with it than with its old interface, right on its own pages. If you ever want the old look back, switch it off under Settings › TowerTorch › Theming.

On the Docker tab it also starts your containers in order: "start postgres, wait until it is healthy, then start nextcloud". A container counts as ready when Docker reports it healthy, a TCP port opens, an HTTP check answers or a log line appears, since most images ship no HEALTHCHECK. CPU, RAM and bandwidth limits apply live, without a restart.

It runs on the host, so it can order the start after the array comes up, and the browser never touches the Docker socket.
