/**
 * POST /api/prompt
 * Crea una nueva entrada en la base de datos Human Prompts de Notion.
 * Body esperado: { nombre, prompt, atmosfera, contacto }
 * Requiere variable de entorno NOTION_TOKEN en Netlify dashboard.
 */

const NOTION_DB = 'fae57479eeeb42b9a063e09dc2494c69';

const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: CORS };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: CORS, body: 'Method Not Allowed' };
  }

  const token = process.env.NOTION_TOKEN;
  if (!token) {
    return {
      statusCode: 500,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'NOTION_TOKEN no configurado' }),
    };
  }

  let body;
  try {
    body = JSON.parse(event.body ?? '{}');
  } catch {
    return {
      statusCode: 400,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'JSON inválido' }),
    };
  }

  const { nombre = '', prompt = '', atmosfera = '', contacto = '' } = body;

  const notionHeaders = {
    'Authorization':  `Bearer ${token}`,
    'Notion-Version': '2022-06-28',
    'Content-Type':   'application/json',
  };

  try {
    const res = await fetch('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers: notionHeaders,
      body: JSON.stringify({
        parent: { database_id: NOTION_DB },
        properties: {
          'Nombre': {
            title: [{ text: { content: nombre } }],
          },
          'Prompt': {
            rich_text: [{ text: { content: prompt } }],
          },
          'Atmósfera': {
            rich_text: [{ text: { content: atmosfera } }],
          },
          'Contacto': {
            rich_text: [{ text: { content: contacto } }],
          },
          'Estado': {
            select: { name: 'Nuevo' },
          },
        },
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      return {
        statusCode: res.status,
        headers: { ...CORS, 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: text }),
      };
    }

    return {
      statusCode: 200,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true }),
    };

  } catch (err) {
    return {
      statusCode: 500,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: err.message }),
    };
  }
};
