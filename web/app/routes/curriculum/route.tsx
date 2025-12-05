export default function Curriculum() {
  return (
    <section className="flex flex-col items-center justify-start pt-24 px-4">
      <h1 className="text-4xl font-semibold mb-6 text-center">Find your lesson</h1>
      <form className="w-full max-w-lg flex flex-col items-center">
        <label className="input input-lg w-full" htmlFor="lesson-search">
          <span className="sr-only">Search lessons</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="w-6 h-6 mr-2 opacity-50"
          >
            <path
              fillRule="evenodd"
              d="M10.5 3.75a6.75 6.75 0 1 0 0 13.5 6.75 6.75 0 0 0 0-13.5ZM2.25 10.5a8.25 8.25 0 1 1 14.59 5.28l4.69 4.69a.75.75 0 1 1-1.06 1.06l-4.69-4.69A8.25 8.25 0 0 1 2.25 10.5Z"
              clipRule="evenodd"
            />
          </svg>

          <input id="lesson-search" type="search" required placeholder="Search lessons..." />
        </label>
      </form>
    </section>
  );
}
