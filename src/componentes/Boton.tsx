import type { ComponentProps } from 'react'

export function Boton(props: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      {...props}
      className="cursor-pointer rounded-md bg-radiant px-5 py-3 font-semibold text-fondo hover:brightness-110 disabled:cursor-default disabled:opacity-60"
    />
  )
}
