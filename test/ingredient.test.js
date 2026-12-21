const {expect} = require('chai');
const AnyList = require('../lib/index');
const Ingredient = require('../lib/ingredient');
const Recipe = require('../lib/recipe');

// Offline: no credentials, no network.
describe('Ingredient headings (offline)', () => {
	let client;
	let context;

	beforeEach(() => {
		client = new AnyList({email: 'test@example.com', password: 'x'});
		context = {client: client.client, protobuf: client.protobuf, uid: 'user-1'};
	});

	it('should expose isHeading from the decoded ingredient', () => {
		const heading = new Ingredient({identifier: 'i-1', name: 'Sauce', isHeading: true}, context);
		const plain = new Ingredient({identifier: 'i-2', name: 'Tomatoes'}, context);

		expect(heading.isHeading).to.equal(true);
		expect(plain.isHeading).to.not.equal(true);
	});

	it('should update isHeading through the setter', () => {
		const ingredient = new Ingredient({identifier: 'i-1', name: 'Sauce'}, context);

		ingredient.isHeading = true;
		expect(ingredient.isHeading).to.equal(true);
		expect(ingredient.toJSON().isHeading).to.equal(true);

		ingredient.isHeading = false;
		expect(ingredient.isHeading).to.equal(false);
		expect(ingredient.toJSON().isHeading).to.equal(false);
	});

	it('should keep isHeading through an _encode() round trip', () => {
		const heading = new Ingredient({identifier: 'i-1', name: 'Sauce'}, context);
		heading.isHeading = true;

		const decoded = client.protobuf.PBIngredient.decode(heading._encode().toBuffer());
		const roundTripped = new Ingredient(decoded, context);

		expect(roundTripped.isHeading).to.equal(true);
	});

	it('should read headings on recipe ingredients returned by getRecipes()', async () => {
		const body = new client.protobuf.PBUserDataResponse({
			recipeDataResponse: {
				recipeDataId: 'data-1',
				recipes: [{
					identifier: 'r-1',
					name: 'Pasta',
					ingredients: [
						{identifier: 'i-1', name: 'Sauce', isHeading: true},
						{identifier: 'i-2', name: 'Tomatoes', quantity: '2'},
					],
				}],
				recipeCollections: [],
			},
		}).toBuffer();
		client.client = {post: async url => (url === 'data/user-data/get' ? {statusCode: 200, body} : {})};

		const [recipe] = await client.getRecipes();

		expect(recipe.ingredients.map(i => Boolean(i.isHeading))).to.deep.equal([true, false]);
	});

	it('should encode a heading set on a recipe ingredient', () => {
		const recipe = new Recipe({
			identifier: 'r-1',
			name: 'Pasta',
			ingredients: [{identifier: 'i-1', name: 'Sauce'}, {identifier: 'i-2', name: 'Tomatoes'}],
		}, {...context, recipeDataId: 'data-1'});
		recipe.ingredients[0].isHeading = true;

		const decoded = client.protobuf.PBRecipe.decode(recipe._encode().toBuffer());

		expect(decoded.ingredients.map(i => Boolean(i.isHeading))).to.deep.equal([true, false]);
	});
});
