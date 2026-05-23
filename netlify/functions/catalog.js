/**
 * GET /api/catalog
 * Devuelve las pinturas visibles del catálogo Notion, ordenadas por Orden ASC.
 * Requiere variable de entorno NOTION_TOKEN en Netlify dashboard.
 */

const NOTION_DB = 'c228c352017b4adaa4cb3c2e99dc8237';

const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: CORS };
  }

  const token = process.env.NOTION_TOKEN;
  if (!token) {
    return {
      statusCode: 500,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'NOTION_TOKEN no configurado' }),
    };
  }

  const notionHeaders = {
    'Authorization':  `Bearer ${token}`,
    'Notion-Version': '2022-06-28',
    'Content-Type':   'application/json',
  };

  try {
    const res = await fetch(
      `https://api.notion.com/v1/databases/${NOTION_DB}/query`,
      {
        method: 'POST',
        headers: notionHeaders,
        body: JSON.stringify({
          filter: {
            property: 'Visible',
            checkbox: { equals: true },
          },
          sorts: [
            { property: 'Orden', direction: 'ascending' },
          ],
        }),
      }
    );

    if (!res.ok) {
      const text = await res.text();
      return {
        statusCode: res.status,
        headers: { ...CORS, 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: text }),
      };
    }

    const data = await res.json();

    const paintings = data.results.map((page) => {
      const p = page.properties;

      const titulo = p['Título']?.title?.[0]?.plain_text   ?? '';
      const frase  = p['Frase']?.rich_text?.[0]?.plain_text ?? '';
      const orden  = p['Orden']?.number                     ?? 999;

      const files    = p['Imagen']?.files ?? [];
      const file     = files[0];
      const imagenUrl =
        file?.type === 'file'     ? file.file.url     :
        file?.type === 'external' ? file.external.url : null;

      return { titulo, frase, imagenUrl, orden };
    });

    return {
      statusCode: 200,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify(paintings),
    };

  } catch (err) {
    return {
      statusCode: 500,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: err.message }),
    };
  }
};
