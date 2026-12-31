# 한 소절

음악을 몰라도 가락을 제안받아 고르고, 고쳐서 내 곡을 만드는 작곡 웹앱(PWA)입니다.
곡은 각자의 기기 안에만 저장됩니다. 로그인과 서버가 없습니다.

- 릴스·영상용: 15·30·60초에 정확히 끝나는 곡 / 게임·앱용: 이음새 없이 반복되는 곡
- 음악 파일(WAV) 저장, 작곡 파일(JSON)로 다른 기기에서 이어 만들기
- `theory.js` 가락 제안과 곡 구성, `audio.js` 연주와 파일 만들기, `app.js` 화면, `sounds/` 악기 소리, `sw.js` 오프라인
- 고칠 때마다 `sw.js`의 VERSION과 파일들의 `?v=` 숫자를 함께 올립니다

## 악기 소리 출처

- FluidR3 GM (Frank Wen), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/us/), [midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts)에서 받아 일부 음만 골라 묶음
- [Versilian Community Sample Library](https://github.com/sgossner/VCSL), CC0, 타악기를 잘라 크기를 맞춤
- 글꼴: Gmarket Sans (눈누 CDN)
