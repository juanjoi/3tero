// The same download with the file name at the end of the address: Bambu Studio names the project after
// the last part of the link it is given (bambustudio://open?file=…), so it must end in "….3mf".
export default defineEventHandler(sendProjectFile)
