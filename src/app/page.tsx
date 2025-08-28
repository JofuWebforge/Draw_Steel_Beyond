export default function HomePage() {
  return (
    <div className="container mx-auto p-8">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">Draw Steel Beyond</h1>
        <p className="text-xl text-gray-600">
          Digital compendium and character builder for MCDM's Draw Steel RPG
        </p>
      </div>
      
      <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold mb-3">Digital Compendium</h2>
          <p className="text-gray-600 mb-4">
            Browse and search all Draw Steel rules, abilities, classes, and content.
          </p>
          <a 
            href="/compendium" 
            className="inline-block bg-draw-steel-red text-white px-4 py-2 rounded hover:bg-red-700"
          >
            Explore Compendium
          </a>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold mb-3">Character Builder</h2>
          <p className="text-gray-600 mb-4">
            Create and manage your Draw Steel characters with our guided builder.
          </p>
          <a 
            href="/character-builder" 
            className="inline-block bg-draw-steel-red text-white px-4 py-2 rounded hover:bg-red-700"
          >
            Build Character
          </a>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold mb-3">Campaign Management</h2>
          <p className="text-gray-600 mb-4">
            Directors can manage campaigns and view player character sheets.
          </p>
          <a 
            href="/campaigns" 
            className="inline-block bg-draw-steel-red text-white px-4 py-2 rounded hover:bg-red-700"
          >
            Manage Campaigns
          </a>
        </div>
      </div>
      
      <div className="mt-12 text-center">
        <h3 className="text-2xl font-semibold mb-4">AI-Accelerated Development</h3>
        <p className="text-gray-600">
          This project leverages AI tools for rapid development with human validation.
        </p>
      </div>
    </div>
  )
}