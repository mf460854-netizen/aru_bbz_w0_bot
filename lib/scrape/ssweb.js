async function ssweb(url, device) {
  try {
    const domain = "https://www.screenshotmachine.com"
    const init = await fetch(domain + "/")
    const setCookie = init.headers.get("set-cookie")
    const session = setCookie ? setCookie.split(";")[0] : ""

    const headers = {
      "sec-ch-ua-platform": '"Android"',
      "x-requested-with": "XMLHttpRequest",
      "user-agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Mobile Safari/537.36",
      "accept": "*/*",
      "sec-ch-ua": '"Not:A-Brand";v="99", "Google Chrome";v="145", "Chromium";v="145"',
      "content-type": "application/x-www-form-urlencoded; charset=UTF-8",
      "sec-ch-ua-mobile": "?1",
      "origin": domain,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      "referer": domain + "/",
      "accept-language": "id,en-US;q=0.9,en;q=0.8,ar;q=0.7",
      "cookie": `homepage-tab=screenshot; ${session}`
    }

    const body = new URLSearchParams({
      url: url,
      device: device,
      cacheLimit: "0"
    })

    const response = await fetch(`${domain}/capture.php`, {
      method: "POST",
      headers: headers,
      body: body.toString()
    })

    const data = await response.json()
    if (data.status === "success") {
      const resultUrl = `${domain}/${data.link}`
      const imageRes = await fetch(resultUrl, {
        headers: {
          ...headers,
          "accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
          "sec-fetch-dest": "document",
          "sec-fetch-mode": "navigate"
        }
      })
      const arrayBuffer = await imageRes.arrayBuffer()
      return Buffer.from(arrayBuffer)
    }
    return null
  } catch (err) {
    return null
  }
}

module.exports = ssweb