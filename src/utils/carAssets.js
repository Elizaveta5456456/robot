export const CAR_STATUSES = ['green', 'yellow', 'red']

export const CAR_IMAGE_EXTENSIONS = ['png', 'webp', 'jpg', 'jpeg', 'svg']

export function getColorFileIds(status, modelId) {
  const base = String(modelId)
  const ids = [base]
  const n = Number(modelId)

  if (!Number.isNaN(n)) {
    if (status === 'yellow') ids.push(String(n + 5))
    if (status === 'red') ids.push(String(n + 10))
  }

  return [...new Set(ids)]
}

export function getCarImageCandidates(status, modelId) {
  const paths = []
  const fileIds = getColorFileIds(status, modelId)

  for (const ext of CAR_IMAGE_EXTENSIONS) {
    for (const fileId of fileIds) {
      paths.push(`/cars/${status}/${fileId}.${ext}`)
    }
  }

  return paths
}

export function getCarImageUrl(status, modelId, ext = 'png') {
  return `/cars/${status}/${modelId}.${ext}`
}

export function getCarPreviewUrl(modelId, status = 'green') {
  const [firstId] = getColorFileIds(status, modelId)
  return `/cars/${status}/${firstId}.png`
}
