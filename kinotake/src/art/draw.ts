export type Ctx = CanvasRenderingContext2D
export type Paint = string | CanvasGradient
export const ink = '#342329'
export const paper = '#fff9e7'
export const display = '"Dela Gothic One", sans-serif'
export const rounded = '"M PLUS Rounded 1c",sans-serif'
export const numbers = '"Lilita One",sans-serif'

export function style(c: Ctx) {
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
}

export function at(c: Ctx, x: number, y: number, scale: number, draw: () => void, angle = 0) {
  c.save()
  c.translate(x,y)
  if (angle) c.rotate(angle)
  c.scale(scale,scale)
  draw()
  c.restore()
}

function paint(c: Ctx, p: Path2D, fill: Paint | null, width: number, color: Paint) {
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (width) {
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke(p)
  }
}

export function path(c: Ctx, d: string, fill: Paint | null, width = 0, color: Paint = ink) {
  paint(c, new Path2D(d), fill, width, color)
}

export function oval(c: Ctx, x: number, y: number, rx: number, ry: number, fill: Paint | null, width = 0, color: Paint = ink) {
  const p = new Path2D()
  p.ellipse(x,y,rx,ry,0,0,Math.PI * 2)
  paint(c,p,fill,width,color)
}

export function box(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: Paint | null, width = 0, color: Paint = ink) {
  const p = new Path2D()
  p.roundRect(x,y,w,h,r)
  paint(c,p,fill,width,color)
}

export function line(c: Ctx, x: number, y: number, x2: number, y2: number, width: number, color: Paint = ink) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(x2,y2)
  c.stroke()
}

export function gradient(c: Ctx, y1: number, y2: number, ...colors: string[]) {
  const g = c.createLinearGradient(0,y1,0,y2)
  colors.forEach((color,i) => g.addColorStop(i / (colors.length - 1),color))
  return g
}

export function label(c: Ctx, text: string, x: number, y: number, size: number, fill: Paint, stroke = 0, color: Paint = ink, font = rounded) {
  c.font = (font === rounded ? '900 ' : '') + size+'px '+font
  if (stroke) {
    c.lineWidth = stroke
    c.strokeStyle = color
    c.strokeText(text,x,y)
  }
  c.fillStyle = fill
  c.fillText(text,x,y)
}

export function star(c: Ctx, x: number, y: number, r: number, fill: Paint, width = 2, angle = 0, points = 4) {
  at(c,x,y,1,() => {
    const p = new Path2D()
    for (let i = 0; i < points * 2; i++) {
      const radius = i%2 ? r*(points === 4 ? .32 : .52) : r
      p.lineTo(radius * Math.sin(i*Math.PI/points), -radius * Math.cos(i*Math.PI/points))
    }
    p.closePath()
    paint(c,p,fill,width,ink)
  },angle)
}
