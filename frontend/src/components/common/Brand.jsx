// Use the original artwork for both sizes without scaling its white margins.
export default function Brand({ banner = false }) {
  return (
    <svg className={banner ? 'brand-banner' : 'brand'} role="img"
      aria-label={banner ? 'Jara Power. Power Jara, No Dey Worry!' : 'Jara Power'}
      viewBox={banner ? '147 190 798 190' : '0 0 730 166'}>
      {banner ? <image href="/jara-power.png" width="1091" height="542"/> : <>
        <svg width="184" height="166" viewBox="160 200 184 166">
          <image href="/jara-power.png" width="1091" height="542"/>
        </svg>
        <svg x="205" y="34" width="524" height="98" viewBox="410 213 490 92">
          <image href="/jara-power.png" width="1091" height="542"/>
        </svg>
      </>}
    </svg>
  )
}
