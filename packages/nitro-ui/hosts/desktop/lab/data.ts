export function records(count: number) {
  return Array.from({length:count},(_,i) => ({
    id:String(i), cells:['Record ' + (i+1), i % 2 ? 'Archived' : 'Active']
  }))
}
