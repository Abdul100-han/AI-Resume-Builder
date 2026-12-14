/* eslint-disable react/prop-types */
import { filledHobbies } from '@/lib/resume'

function HobbiesPreview({ resumeInfo }) {
  const items = filledHobbies(resumeInfo?.hobbies)
  if (!items.length) return null

  return (
    <div className='cv-entry my-6'>
      <h2 className='cv-section-title text-center font-bold text-sm mb-2' style={{ color: resumeInfo?.themeColor }}>
        Hobbies &amp; Interests
      </h2>
      <hr style={{ borderColor: resumeInfo?.themeColor }} />
      <p className='text-xs my-3 text-center'>{items.map((item) => item.name.trim()).join(' · ')}</p>
    </div>
  )
}

export default HobbiesPreview
