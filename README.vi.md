# 2hongovn Japanese Tools

Thư viện JavaScript không phụ thuộc ngoài, phục vụ học tiếng Nhật và xử lý phụ đề.

[English](README.md)

## Tính năng

- Đọc và ghi phụ đề SRT, WebVTT.
- Kiểm tra thứ tự cue, chồng lấn, nội dung trống, thời lượng và khoảng trống.
- Dịch chuyển thời gian phụ đề.
- Phân tích thành phần chữ, mệnh đề và trợ từ phổ biến trong câu tiếng Nhật.
- Phân đoạn câu thành cụm hiển thị phục vụ trình bày phụ đề.
- Đọc và hiển thị furigana, hoặc chú thích bằng từ điển cách đọc do người dùng cung cấp.
- Chia thể động từ godan, ichidan, suru và kuru.
- CLI kiểm tra/chuyển đổi phụ đề, phân tích câu và chia thể.

Bộ phân đoạn cụm từ và phân tích câu dùng quy tắc minh bạch. Đây không phải bộ phân tích hình thái đầy đủ và dự án không tuyên bố hoàn chỉnh về mặt ngôn ngữ học.

## Yêu cầu

Node.js 20 trở lên. Không có dependency khi chạy.

## Sử dụng thư viện

```js
import {
  analyzeJapaneseSentence,
  conjugateVerb,
  parseSrt,
  segmentPhrases,
  validateCues,
} from '2hongovn-japanese-tools';

const cues = parseSrt(`1
00:00:01,000 --> 00:00:03,500
今日は晴れです。
`);

console.log(validateCues(cues));
console.log(segmentPhrases('今日は晴れているので、公園を散歩しましょう。'));
console.log(analyzeJapaneseSentence('私は毎日、日本語を勉強します。'));
console.log(conjugateVerb('食べる', 'ichidan'));
```

Động từ kết thúc bằng `る` có thể cần khai báo rõ `godan` hoặc `ichidan` vì mặt chữ không phải lúc nào cũng đủ để xác định nhóm.

## Sử dụng CLI

```bash
node bin/japanese-tools.js validate examples/sample.srt
node bin/japanese-tools.js convert examples/sample.srt vtt
node bin/japanese-tools.js analyze '私は毎日、日本語を勉強します。'
node bin/japanese-tools.js conjugate 食べる ichidan
```

## Phát triển

```bash
npm test
npm run check
```

## Dữ liệu và riêng tư

Mọi ví dụ đều là câu ngắn tự tạo cho dự án. Thư viện chạy cục bộ, không gọi mạng và không thu thập dữ liệu người dùng. Không commit kho phụ đề riêng tư, thông tin xác thực hoặc dữ liệu cá nhân.

## Trạng thái dự án

Đây là tiện ích độc lập ở giai đoạn đầu. Repository không chứa ứng dụng 2hongovn, backend Production/Testweb, cơ sở dữ liệu, hệ thống thanh toán, kho phụ đề riêng tư hay khóa bí mật.

## Đóng góp và bảo mật

Xem [CONTRIBUTING.md](CONTRIBUTING.md) và [SECURITY.md](SECURITY.md).

## Giấy phép

MIT. Xem [LICENSE](LICENSE).
