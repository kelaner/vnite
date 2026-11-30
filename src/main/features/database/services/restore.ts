import fse from 'fs-extra'

export async function applyPendingRestore(dataPath: string): Promise<void> {
  const stagedPath = `${dataPath}.restore-ready`
  const oldPath = `${dataPath}.restore-old`
  if (!(await fse.pathExists(stagedPath))) return

  const hadData = await fse.pathExists(dataPath)
  if (hadData) {
    await fse.remove(oldPath)
    await fse.move(dataPath, oldPath)
  }
  try {
    await fse.move(stagedPath, dataPath)
  } catch (error) {
    if (await fse.pathExists(oldPath)) await fse.move(oldPath, dataPath)
    throw error
  }
}
