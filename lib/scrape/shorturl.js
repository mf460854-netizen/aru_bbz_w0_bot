const axios = require("axios")

async function tinyUrl(links) {
  try {
    const res = await axios.get(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(links)}`)
    return res.data.toString()
  } catch (err) {
    throw new Error("Failed to shorten the URL via TinyURL")
  }
}

async function l8Nu(targetUrl, customShort = "") {
  const endpoint = "https://l8.nu/"
  const headers = {
    "content-type": "application/x-www-form-urlencoded",
    "user-agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36"
  }
  const payload = new URLSearchParams({
    "url": targetUrl,
    "keyword": customShort
  })
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: headers,
      body: payload
    })
    const htmlData = await response.text()
    const matchUrl = htmlData.match(/class="short-url"[^>]+value="([^"]+)"/)
    if (matchUrl) {
      return {
        status: "success",
        shortUrl: matchUrl[1]
      }
    }
    const matchError = htmlData.match(/id="error"[^>]*>[\s\S]*?<h5>([\s\S]*?)<\/h5>/)
    return {
      status: "error",
      message: matchError ? matchError[1].trim().replace(/\s+/g, " ") : "Networking Error"
    }
  } catch (err) {
    return {
      status: "error",
      message: err.message
    }
  }
}

async function shrtZone(targetUrl, customShort = "") {
  try {
    const queryCustom = customShort ? `&custom=${customShort}` : ""
    const response = await axios.get(`https://www.shrturl.zone.id/docs/upload?url=${encodeURIComponent(targetUrl)}${queryCustom}`)
    return {
      status: "success",
      shortUrl: response.data.url
    }
  } catch (err) {
    return {
      status: "error",
      message: err.response?.data?.message || "Gagal memendekkan URL via ShrtZone"
    }
  }
}

module.exports = {
  tinyUrl,
  l8Nu,
  shrtZone
}
