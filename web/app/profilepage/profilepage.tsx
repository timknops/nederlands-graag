const ProfileSurveyPage = () => {
  // Hard-coded mode: set this to true to preview the "editing" state
  const isEditing = false;

  return (
    <div className="min-h-screen bg-base-200 p-8 flex justify-center">
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-8">
        {/* left column */}
        <div className="space-y-6">
          <div className="card bg-base-100 shadow-md">
            <div className="card-body">
              <h1 className="text-xl font-semibold">Welcome aboard, Tim!</h1>
              <p className="mt-2 text-sm opacity-80">
                Before we start, we need to get to know you better, so we have a few questions for you.
              </p>
            </div>
          </div>

          <div className="card bg-base-100 shadow-md border border-primary">
            <div className="card-body flex flex-col gap-4">
              <div className="flex items-start gap-4">
                <div className="avatar">
                  <div className="w-20 rounded-full ring ring-primary ring-offset-base-100 ring-offset-2 flex items-center justify-center">
                    <span className="text-lg font-semibold">TK</span>
                  </div>
                </div>

                <div className="flex-1 space-y-1 text-sm">
                  <div>
                    <div className="font-semibold text-base">Nickname</div>
                    {isEditing ? (
                      <input
                        type="text"
                        className="input input-xs input-bordered w-full mt-1"
                        defaultValue="tim_knops"
                      />
                    ) : (
                      <p className="opacity-80">tim_knops</p>
                    )}
                  </div>

                  <div className="mt-3">
                    <div className="font-semibold">Email</div>
                    {isEditing ? (
                      <input
                        type="email"
                        className="input input-xs input-bordered w-full mt-1"
                        defaultValue="tim@example.com"
                      />
                    ) : (
                      <p className="opacity-80">tim@example.com</p>
                    )}
                  </div>

                  <div className="mt-2">
                    <div className="font-semibold">Password</div>
                    {isEditing ? (
                      <input
                        type="password"
                        className="input input-xs input-bordered w-full mt-1"
                        defaultValue="superSecret123"
                      />
                    ) : (
                      <p className="opacity-80">••••••••••</p>
                    )}
                  </div>

                  <div className="mt-2">
                    <div className="font-semibold">Native language</div>
                    {isEditing ? (
                      <select className="select select-xs select-bordered w-full mt-1" defaultValue="Ukrainian">
                        <option value="Ukrainian">Ukrainian</option>
                        <option value="Dutch">Dutch</option>
                        <option value="English">English</option>
                        <option value="German">German</option>
                        <option value="French">French</option>
                      </select>
                    ) : (
                      <p className="opacity-80">Ukrainian</p>
                    )}
                  </div>
                  <div className="mt-2">
                    <div className="font-semibold">Language level</div>
                    {isEditing ? (
                      <select className="select select-xs select-bordered w-full mt-1" defaultValue="B1">
                        <option value="A1">A1 – beginner</option>
                        <option value="A2">A2 – basic</option>
                        <option value="B1">B1 – intermediate</option>
                        <option value="B2">B2 – upper-intermediate</option>
                        <option value="C1">C1 – advanced</option>
                        <option value="C2">C2 – near native</option>
                      </select>
                    ) : (
                      <p className="opacity-80">B1 – intermediate</p>
                    )}
                  </div>
                </div>
              </div>
              {/* edit /save button */}
              <div className="card-actions justify-end pt-2">
                <button type="button" className="btn btn-sm btn-primary" onClick={() => {}}>
                  {isEditing ? 'Save profile' : 'Edit profile'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* right colum questions */}
        <div className="card bg-base-100 shadow-md">
          <div className="card-body space-y-4">
            <h2 className="text-lg font-semibold mb-2">Quick language check</h2>

            {/* question 1 */}
            <div className="card bg-base-200 shadow-sm">
              <div className="card-body py-3">
                <p className="font-semibold text-sm">1. How easily can you read articles or blogs in English?</p>
                <div className="mt-2 space-y-1">
                  <label className="label cursor-pointer justify-start gap-3">
                    <input type="radio" name="q1" className="radio radio-sm checked:bg-primary" />
                    <span className="label-text text-sm">I struggle with almost every sentence.</span>
                  </label>
                  <label className="label cursor-pointer justify-start gap-3">
                    <input type="radio" name="q1" className="radio radio-sm checked:bg-primary" />
                    <span className="label-text text-sm">
                      I understand most things, sometimes I need to look up words.
                    </span>
                  </label>
                  <label className="label cursor-pointer justify-start gap-3">
                    <input type="radio" name="q1" className="radio radio-sm checked:bg-primary" />
                    <span className="label-text text-sm">I read smoothly and understand almost everything.</span>
                  </label>
                </div>
              </div>
            </div>

            {/* question 2 */}
            <div className="card bg-base-200 shadow-sm">
              <div className="card-body py-3">
                <p className="font-semibold text-sm">2. How well do you understand spoken English (shows, videos)?</p>
                <div className="mt-2 space-y-1">
                  <label className="label cursor-pointer justify-start gap-3">
                    <input type="radio" name="q2" className="radio radio-sm checked:bg-primary" />
                    <span className="label-text text-sm">I need subtitles and still miss a lot.</span>
                  </label>
                  <label className="label cursor-pointer justify-start gap-3">
                    <input type="radio" name="q2" className="radio radio-sm checked:bg-primary" />
                    <span className="label-text text-sm">
                      With subtitles it&apos;s fine; without them it can be challenging.
                    </span>
                  </label>
                  <label className="label cursor-pointer justify-start gap-3">
                    <input type="radio" name="q2" className="radio radio-sm checked:bg-primary" />
                    <span className="label-text text-sm">I understand most conversations without subtitles.</span>
                  </label>
                </div>
              </div>
            </div>

            {/* question 3 */}
            <div className="card bg-base-200 shadow-sm">
              <div className="card-body py-3">
                <p className="font-semibold text-sm">3. How comfortable are you with writing in English?</p>
                <div className="mt-2 space-y-1">
                  <label className="label cursor-pointer justify-start gap-3">
                    <input type="radio" name="q3" className="radio radio-sm checked:bg-primary" />
                    <span className="label-text text-sm">Short sentences are okay, but I make a lot of mistakes.</span>
                  </label>
                  <label className="label cursor-pointer justify-start gap-3">
                    <input type="radio" name="q3" className="radio radio-sm checked:bg-primary" />
                    <span className="label-text text-sm">
                      I can write normal emails or messages with some mistakes.
                    </span>
                  </label>
                  <label className="label cursor-pointer justify-start gap-3">
                    <input type="radio" name="q3" className="radio radio-sm checked:bg-primary" />
                    <span className="label-text text-sm">I can write clear, longer texts without much effort.</span>
                  </label>
                </div>
              </div>
            </div>

            {/* question 4 */}
            <div className="card bg-base-200 shadow-sm">
              <div className="card-body py-3">
                <p className="font-semibold text-sm">4. How does a spontaneous conversation in English feel for you?</p>
                <div className="mt-2 space-y-1">
                  <label className="label cursor-pointer justify-start gap-3">
                    <input type="radio" name="q4" className="radio radio-sm checked:bg-primary" />
                    <span className="label-text text-sm">I often freeze and find it hard to respond.</span>
                  </label>
                  <label className="label cursor-pointer justify-start gap-3">
                    <input type="radio" name="q4" className="radio radio-sm checked:bg-primary" />
                    <span className="label-text text-sm">I can talk, but I regularly search for words.</span>
                  </label>
                  <label className="label cursor-pointer justify-start gap-3">
                    <input type="radio" name="q4" className="radio radio-sm checked:bg-primary" />
                    <span className="label-text text-sm">
                      I speak quite fluently and understand the other person well.
                    </span>
                  </label>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button type="button" className="btn btn-primary btn-sm">
                Continue
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default ProfileSurveyPage;
