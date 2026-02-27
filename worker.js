// CPU burn loop — runs forever until terminate() is called.
// Each worker pins one CPU core at 100%.

while (true) {
  let x = 1.0;
  for (let i = 0; i < 500000; i++) {
    x = x * 1.00001 + 0.00001;
  }
}
