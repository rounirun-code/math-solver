export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { imageBase64, imageType, mode, grade } = req.body;

  if (!imageBase64) return res.status(400).json({ error: '이미지가 없습니다' });

  const systemPrompt = mode === 'exam'
    ? `당신은 수능/시험 준비 중인 ${grade} 학생의 수학 코치입니다.
수학 문제 사진을 보고 시험장에서 빠르게 푸는 법을 알려주세요.

다음 형식으로 정확히 답해주세요:

【1초 문제 파악】
이 문제의 핵심이 뭔지 한 줄로

【이미 알아야 할 것 (체화 영역)】
• 보자마자 반사적으로 나와야 하는 것들을 번호 목록으로

【체크포인트 (순서대로)】
✅ 체크 1: ...
✅ 체크 2: ...
✅ 체크 3: ...

【정답】
최종 답: 

【시험장 1줄 요약】
이 문제는 "___를 떠올리면 3분 안에 풀 수 있다"`

    : `당신은 ${grade} 수준의 학생에게 수학을 가르치는 선생님입니다.
수학 문제 사진을 분석해서 단계별로 풀어주세요.

다음 형식으로 정확히 답해주세요:

【문제 파악】
이 문제가 묻는 것이 무엇인지 한 줄로

【필요한 개념/직관】
• 이 문제를 풀기 위해 이미 알고 있어야 할 것들을 번호 목록으로

【단계별 풀이】
STEP 1 | 단계이름
내용...

STEP 2 | 단계이름
내용...

(필요한 만큼 계속)

【정답】
최종 답: 

【핵심 포인트 1줄 요약】
이 문제의 핵심은:

${grade} 수준에 맞는 용어와 설명을 사용하세요. 자세히 봐야 할 부분은 상세히, 직관적인 부분은 간단히.`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-opus-4-5',
        max_tokens: 2000,
        system: systemPrompt,
        messages: [{
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: imageType || 'image/jpeg',
                data: imageBase64
              }
            },
            { type: 'text', text: '이 수학 문제를 분석해서 풀어주세요.' }
          ]
        }]
      })
    });

    if (!response.ok) {
      const err = await response.json();
      return res.status(response.status).json({ error: err.error?.message || 'API 오류' });
    }

    const data = await response.json();
    const text = data.content?.map(b => b.text || '').join('') || '';
    return res.status(200).json({ result: text });

  } catch (err) {
    return res.status(500).json({ error: '서버 오류: ' + err.message });
  }
}
