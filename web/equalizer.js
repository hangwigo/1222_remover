// SPDX-License-Identifier: MIT
// Copyright (c) 2026 LayerTune contributors
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
// The above copyright notice and this permission notice shall be included in
// all copies or substantial portions of the Software.
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
// THE SOFTWARE.

class GraphicEQ {
  static frequencies = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
  static presets = {
    flat: Array(10).fill(0),
    bassBoost: [4, 5, 3, 1, 0, 0, 0, 0, 0, 0],
    presence: [-3, -2, -1, -2, 0, 2, 3, 2, 1, 0],
    bright: [0, 0, 0, 0, 0, 0, 1, 2, 3, 4]
  };

  enabled = true;
  gains = [...GraphicEQ.presets.flat];
  filters = [];

  get levels() {
    return this.enabled ? this.gains : GraphicEQ.presets.flat;
  }

  connect(input, output) {
    let previous = input;
    this.filters = GraphicEQ.frequencies.map((frequency, index) => {
      const filter = input.context.createBiquadFilter();
      filter.type = 'peaking';
      filter.frequency.value = frequency;
      filter.Q.value = 1.4;
      filter.gain.value = this.levels[index];
      previous.connect(filter);
      previous = filter;
      return filter;
    });
    previous.connect(output);
  }

  update() {
    this.filters.forEach((filter, index) => {
      filter.gain.setTargetAtTime(this.levels[index], filter.context.currentTime, 0.012);
    });
  }
}
