export class Queue {
  #head
  #tail
  #size = 0

  get size () {
    return this.#size
  }

  enqueue (value) {
    const node = { value, next: undefined }
    if (this.#tail) this.#tail.next = node
    else this.#head = node
    this.#tail = node
    this.#size++
  }

  dequeue () {
    if (!this.#head) return undefined
    const { value, next } = this.#head
    this.#head = next
    if (!next) this.#tail = undefined
    this.#size--
    return value
  }

  peek () {
    return this.#head?.value
  }

  isEmpty () {
    return this.#size === 0
  }

  clear () {
    this.#head = this.#tail = undefined
    this.#size = 0
  }
}
