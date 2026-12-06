export async function modelJson(system, context, signal, request = fetch) {
  if (!process.env.OPENAI_API_KEY || !process.env.OPENAI_MODEL) throw Error('Missing model configuration');
  const response = await request('https://api.openai.com/v1/chat/completions', {
    method:'POST', signal, headers:{Authorization:'Bearer ' + process.env.OPENAI_API_KEY, 'Content-Type':'application/json'},
    body:JSON.stringify({model:process.env.OPENAI_MODEL, response_format:{type:'json_object'}, messages:[
      {role:'system',content:system}, {role:'user',content:JSON.stringify(context)}
    ]})
  });
  if (!response.ok) throw Error('Model unavailable');
  const result = await response.json();
  return JSON.parse(result.choices[0].message.content);
}
