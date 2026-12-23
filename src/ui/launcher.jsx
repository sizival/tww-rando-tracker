import _ from 'lodash';
import React from 'react';
import { Oval } from 'react-loader-spinner';
import { ToastContainer, toast } from 'react-toastify';

import HEADER_IMAGE from '../images/header.png';
import Locations from '../services/locations';
import Permalink from '../services/permalink';
import TrackerController from '../services/tracker-controller';

import DropdownOptionInput from './dropdown-option-input';
import OptionsTable from './options-table';
import Storage from './storage';
import ToggleOptionInput from './toggle-option-input';

import 'react-toastify/dist/ReactToastify.css';
import 'react-toggle/style.css';

const ATTRIBUTION = 'Maintained by wooferzfg • Random Settings changes by '
  + 'Colfra, Natolumin, sizival • Original Tracker by BigDunka • ';

export default class Launcher extends React.PureComponent {
  static notifyAboutUpdate() {
    const { serviceWorker } = navigator;
    if (_.isNil(serviceWorker) || _.isNil(serviceWorker.controller)) {
      // Don't prompt for update when service worker gets removed
      return;
    }

    toast.warn(
      'A new version of the tracker is available! Click here to reload.',
      {
        autoClose: false,
        closeOnClick: true,
        onClick: () => window.location.reload(),
      },
    );
  }

  static openTrackerWindow(route) {
    const windowWidth = 1797;
    const windowHeight = 585;

    window.open(
      `#/tracker${route}`,
      '_blank',
      `width=${windowWidth},height=${windowHeight},titlebar=0,menubar=0,toolbar=0`,
    );
  }

  static introductionContainer() {
    return (
      <div className="introduction">
        <div className="content">
          <div className="title">
            TWW Randomizer Tracker Random Settings
          </div>
          <div className="text">
            This tracker is intended to be used for the
            {' '}
            <a href="https://github.com/sizival/wwrando/releases">Random Settings version of TWW Randomizer</a>
            .
            <br />
            The purpose of this tracker is enable you to alter settings while playing
            a random settings seed.
            <br />
            You can find the standard version of the tracker
            {' '}
            <a href="https://www.wooferzfg.me/tww-rando-tracker/">here</a>
            .
          </div>
          <div className="heading">
            Changing Settings
          </div>
          <div className="text">
            The default starting state for this tracker will enable all the settings
            and the minimum amount of starting items
            <br />
            When you launch the tracker, you will see a button at the bottom called &quot;
            <u>Open Random Settings Window</u>
            &quot;.
            <br />
            A pop-up will appear showing the same visuals as the launcher,
            allowing you change settings as required.
            <br />
            From there you can make adjustments to the settings, and press apply at the bottom.
            The tracker will reflect the changes you have made.
          </div>
          <div className="heading">
            Toggle States
          </div>
          <div className="text">
            The settings window within the tracker will now show a three-way toggle.
            <ul>
              <li>
                &quot;Off&quot; (Toggle to the left and red)
                - The setting is turned off.
              </li>
              <li>
                &quot;On&quot; (Toggle is at the centre and grey)
                - This setting is turned on.
              </li>
              <li>
                &quot;Certain&quot; (Toggle is to the right and blue)
                - Locations with these settings will additionally have an underline.
              </li>
            </ul>
          </div>
          <div className="heading">
            Tracking starting items
          </div>
          <div className="text">
            To change the starting items of the seed (for sphere tracking), click the
            &quot;Starting Item Selection&quot; button.
            <br />
            This will put the tracker in starting item selection mode, where any items you select
            will be considered as
            starting items for the purpose of sphere tracking
            <br />
            Click the &quot;Starting Item Selection&quot; button again to go back to tracking
            items obtained during play
          </div>
          <div className="heading">
            Additional Information
          </div>
          <div className="text">
            <ul>
              <li>
                <a href="https://docs.google.com/document/d/1qMvuXvK0GhdKK-_elmzCJmpEU2a5ec18554MOSXn4c0">Hint Stones locations</a>
              </li>
              <li>
                <a href="https://drive.google.com/file/d/1mPhzoxL0wAPs7-a5Q1tM5AOx5jpb3lx9/view">Caves Interior Guide (for randomized entrances)</a>
              </li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  constructor() {
    super();

    this.state = {
      excludedLocationsError: null,
      excludedLocationsPermalink: '',
      isLoading: true,
    };

    this.initialize();

    this.clearExcludedLocations = this.clearExcludedLocations.bind(this);
    this.launchNewTracker = this.launchNewTracker.bind(this);
    this.loadFromFile = this.loadFromFile.bind(this);
    this.loadFromSave = this.loadFromSave.bind(this);
    this.setOptionValue = this.setOptionValue.bind(this);
  }

  componentDidMount() {
    const { serviceWorker } = navigator;

    if (!_.isNil(serviceWorker) && !_.isNil(serviceWorker.controller)) {
      // Don't prompt for update when there was no service worker previously installed
      serviceWorker.addEventListener('controllerchange', Launcher.notifyAboutUpdate);
    }
  }

  componentWillUnmount() {
    const { serviceWorker } = navigator;

    if (!_.isNil(serviceWorker)) {
      serviceWorker.removeEventListener('controllerchange', Launcher.notifyAboutUpdate);
    }
  }

  getOptionValue(optionName) {
    const { options } = this.state;

    return _.get(options, optionName);
  }

  setOptionValue(optionName, newValue) {
    const { options } = this.state;

    _.set(options, optionName, newValue);

    this.updateOptions(options);
  }

  async initialize() {
    const permalink = Permalink.DEFAULT_PERMALINK;

    // Need to initialize locations first since that is required for parsing
    // excluded locations in permalink
    await TrackerController.initializeLocationsAndMacros(permalink);

    const options = Permalink.decode(permalink);

    this.setState({
      options,
      permalink,
      isLoading: false,
    });
  }

  loadPermalink(permalinkInput) {
    try {
      const options = Permalink.decode(permalinkInput);

      this.updateOptions(options);
    } catch (err) {
      toast.error('Invalid permalink!');
    }
  }

  loadExcludedLocations(excludedLocationsPermalink) {
    // The input is the only source of excluded locations, so nothing is excluded if it's invalid
    let excludedLocations = Locations.mapLocations(() => false);
    let excludedLocationsError = null;

    if (!_.isEmpty(_.trim(excludedLocationsPermalink))) {
      try {
        excludedLocations = Permalink.decodeExcludedLocations(excludedLocationsPermalink);
      } catch (err) {
        excludedLocationsError = err.message;
      }
    }

    this.setState({ excludedLocationsError, excludedLocationsPermalink });
    this.setOptionValue(Permalink.OPTIONS.EXCLUDED_LOCATIONS, excludedLocations);
  }

  clearExcludedLocations() {
    this.loadExcludedLocations('');
  }

  updateOptions(options) {
    const permalink = Permalink.encode(options);

    this.setState({
      options,
      permalink,
    });
  }

  toggleInput({ labelText, optionName }) {
    const optionValue = this.getOptionValue(optionName);

    return (
      <ToggleOptionInput
        key={optionName}
        labelText={labelText}
        optionName={optionName}
        optionValue={optionValue}
        setOptionValue={this.setOptionValue}
      />
    );
  }

  dropdownInput({ labelText, optionName, isDisabled = false }) {
    const optionValue = this.getOptionValue(optionName);

    return (
      <DropdownOptionInput
        key={optionName}
        labelText={labelText}
        optionName={optionName}
        optionValue={optionValue}
        setOptionValue={this.setOptionValue}
        isDisabled={isDisabled}
      />
    );
  }

  // Kept for when random settings permalinks can be parsed; see commit dd7a816.
  // eslint-disable-next-line react/no-unused-class-component-methods
  permalinkContainer() {
    const { permalink } = this.state;

    return (
      <div className="permalink-container">
        <div className="permalink-label">Permalink:</div>
        <div className="permalink-input">
          <input
            placeholder="Permalink"
            className="permalink"
            onChange={(event) => this.loadPermalink(event.target.value)}
            value={permalink}
          />
        </div>
      </div>
    );
  }

  excludedLocationsContainer() {
    const { excludedLocationsError, excludedLocationsPermalink } = this.state;

    const excludedLocations = this.getOptionValue(Permalink.OPTIONS.EXCLUDED_LOCATIONS);
    const numExcluded = _.sumBy(
      _.values(excludedLocations),
      (detailedLocations) => _.size(_.filter(detailedLocations)),
    );

    return (
      <fieldset className="excluded-locations">
        <legend>Excluded Locations</legend>
        <div className="permalink-container">
          <div className="permalink-label">Excluded locations permalink:</div>
          <div className="permalink-input">
            <input
              aria-label="Excluded locations permalink"
              placeholder="Paste a random settings permalink"
              className="permalink"
              onChange={(event) => this.loadExcludedLocations(event.target.value)}
              value={excludedLocationsPermalink}
            />
          </div>
          <button
            type="button"
            disabled={_.isEmpty(excludedLocationsPermalink)}
            onClick={this.clearExcludedLocations}
          >
            Clear
          </button>
        </div>
        <div className="excluded-locations-status" role="status">
          {excludedLocationsError ?? `${numExcluded} ${numExcluded === 1 ? 'location' : 'locations'} excluded`}
        </div>
      </fieldset>
    );
  }

  progressItemLocationsTable() {
    return (
      <OptionsTable
        title="Progress Item Locations"
        numColumns={3}
        options={[
          this.toggleInput({
            labelText: 'Dungeons',
            optionName: Permalink.OPTIONS.PROGRESSION_DUNGEONS,
          }),
          this.toggleInput({
            labelText: 'Puzzle Secret Caves',
            optionName: Permalink.OPTIONS.PROGRESSION_PUZZLE_SECRET_CAVES,
          }),
          this.toggleInput({
            labelText: 'Combat Secret Caves',
            optionName: Permalink.OPTIONS.PROGRESSION_COMBAT_SECRET_CAVES,
          }),
          this.toggleInput({
            labelText: 'Savage Labyrinth',
            optionName: Permalink.OPTIONS.PROGRESSION_SAVAGE_LABYRINTH,
          }),
          this.toggleInput({
            labelText: 'Island Puzzles',
            optionName: Permalink.OPTIONS.PROGRESSION_ISLAND_PUZZLES,
          }),
          this.toggleInput({
            labelText: 'Dungeon Secrets',
            optionName: Permalink.OPTIONS.PROGRESSION_DUNGEON_SECRETS,
          }),
          this.toggleInput({
            labelText: 'Tingle Chests',
            optionName: Permalink.OPTIONS.PROGRESSION_TINGLE_CHESTS,
          }),
          this.toggleInput({
            labelText: 'Great Fairies',
            optionName: Permalink.OPTIONS.PROGRESSION_GREAT_FAIRIES,
          }),
          this.toggleInput({
            labelText: 'Submarines',
            optionName: Permalink.OPTIONS.PROGRESSION_SUBMARINES,
          }),
          this.toggleInput({
            labelText: 'Lookout Platforms and Rafts',
            optionName: Permalink.OPTIONS.PROGRESSION_PLATFORMS_RAFTS,
          }),
          this.toggleInput({
            labelText: 'Short Sidequests',
            optionName: Permalink.OPTIONS.PROGRESSION_SHORT_SIDEQUESTS,
          }),
          this.toggleInput({
            labelText: 'Long Sidequests',
            optionName: Permalink.OPTIONS.PROGRESSION_LONG_SIDEQUESTS,
          }),
          this.toggleInput({
            labelText: 'Spoils Trading',
            optionName: Permalink.OPTIONS.PROGRESSION_SPOILS_TRADING,
          }),
          this.toggleInput({
            labelText: 'Eye Reef Chests',
            optionName: Permalink.OPTIONS.PROGRESSION_EYE_REEF_CHESTS,
          }),
          this.toggleInput({
            labelText: 'Big Octos and Gunboats',
            optionName: Permalink.OPTIONS.PROGRESSION_BIG_OCTOS_GUNBOATS,
          }),
          this.toggleInput({
            labelText: 'Miscellaneous',
            optionName: Permalink.OPTIONS.PROGRESSION_MISC,
          }),
          this.toggleInput({
            labelText: 'Minigames',
            optionName: Permalink.OPTIONS.PROGRESSION_MINIGAMES,
          }),
          this.toggleInput({
            labelText: 'Battlesquid Minigame',
            optionName: Permalink.OPTIONS.PROGRESSION_BATTLESQUID,
          }),
          this.toggleInput({
            labelText: 'Free Gifts',
            optionName: Permalink.OPTIONS.PROGRESSION_FREE_GIFTS,
          }),
          this.toggleInput({
            labelText: 'Mail',
            optionName: Permalink.OPTIONS.PROGRESSION_MAIL,
          }),
          this.toggleInput({
            labelText: 'Expensive Purchases',
            optionName: Permalink.OPTIONS.PROGRESSION_EXPENSIVE_PURCHASES,
          }),
          this.toggleInput({
            labelText: 'Sunken Treasure (From Triforce Charts)',
            optionName: Permalink.OPTIONS.PROGRESSION_TRIFORCE_CHARTS,
          }),
          this.toggleInput({
            labelText: 'Sunken Treasure (From Treasure Charts)',
            optionName: Permalink.OPTIONS.PROGRESSION_TREASURE_CHARTS,
          }),
          this.toggleInput({
            labelText: 'Dungeon Rupees',
            optionName: Permalink.OPTIONS.PROGRESSION_RUPEE_DUNGEON,
          }),
          this.toggleInput({
            labelText: 'Overworld Rupees',
            optionName: Permalink.OPTIONS.PROGRESSION_RUPEE_OVERWORLD,
          }),
          this.toggleInput({
            labelText: 'Blue ChuChu Drops',
            optionName: Permalink.OPTIONS.PROGRESSION_BLUE_CHU_JELLIES,
          }),
          this.toggleInput({
            labelText: 'Orca Minigame',
            optionName: Permalink.OPTIONS.PROGRESSION_ORCA_MINIGAME,
          }),
        ]}
      />
    );
  }

  entranceRandomizerOptionsTable() {
    return (
      <OptionsTable
        title="Entrance Randomizer Options"
        numColumns={2}
        options={[
          this.toggleInput({
            labelText: 'Dungeons',
            optionName: Permalink.OPTIONS.RANDOMIZE_DUNGEON_ENTRANCES,
          }),
          this.toggleInput({
            labelText: 'Nested Bosses',
            optionName: Permalink.OPTIONS.RANDOMIZE_BOSS_ENTRANCES,
          }),
          this.toggleInput({
            labelText: 'Nested Minibosses',
            optionName: Permalink.OPTIONS.RANDOMIZE_MINIBOSS_ENTRANCES,
          }),
          this.toggleInput({
            labelText: 'Secret Caves',
            optionName: Permalink.OPTIONS.RANDOMIZE_SECRET_CAVE_ENTRANCES,
          }),
          this.toggleInput({
            labelText: 'Inner Secret Caves',
            optionName: Permalink.OPTIONS.RANDOMIZE_SECRET_CAVE_INNER_ENTRANCES,
          }),
          this.toggleInput({
            labelText: 'Fairy Fountains',
            optionName: Permalink.OPTIONS.RANDOMIZE_FAIRY_FOUNTAIN_ENTRANCES,
          }),
          this.dropdownInput({
            labelText: 'Mixing',
            optionName: Permalink.OPTIONS.MIX_ENTRANCES,
            isDisabled: (
              !this.getOptionValue(Permalink.OPTIONS.RANDOMIZE_DUNGEON_ENTRANCES)
              && !this.getOptionValue(Permalink.OPTIONS.RANDOMIZE_BOSS_ENTRANCES)
              && !this.getOptionValue(Permalink.OPTIONS.RANDOMIZE_MINIBOSS_ENTRANCES)
            ) || (
              !this.getOptionValue(Permalink.OPTIONS.RANDOMIZE_SECRET_CAVE_ENTRANCES)
              && !this.getOptionValue(Permalink.OPTIONS.RANDOMIZE_SECRET_CAVE_INNER_ENTRANCES)
              && !this.getOptionValue(Permalink.OPTIONS.RANDOMIZE_FAIRY_FOUNTAIN_ENTRANCES)
            ),
          }),
        ]}
      />
    );
  }

  additionalOptionsTable() {
    return (
      <OptionsTable
        title="Additional Options"
        numColumns={2}
        options={[
          this.dropdownInput({
            labelText: 'Sword Mode',
            optionName: Permalink.OPTIONS.SWORD_MODE,
          }),
          this.dropdownInput({
            labelText: 'Triforce Shards to Start With',
            optionName: Permalink.OPTIONS.NUM_STARTING_TRIFORCE_SHARDS,
          }),
          this.toggleInput({
            labelText: 'Required Bosses Mode',
            optionName: Permalink.OPTIONS.REQUIRED_BOSSES,
          }),
          this.dropdownInput({
            labelText: 'Number of Required Bosses',
            optionName: Permalink.OPTIONS.NUM_REQUIRED_BOSSES,
            isDisabled: !this.getOptionValue(Permalink.OPTIONS.REQUIRED_BOSSES),
          }),
          this.dropdownInput({
            labelText: 'Small Keys Shuffle',
            optionName: Permalink.OPTIONS.SHUFFLE_SMALL_KEYS,
          }),
          this.dropdownInput({
            labelText: 'Big Keys Shuffle',
            optionName: Permalink.OPTIONS.SHUFFLE_BIG_KEYS,
          }),
          this.toggleInput({
            labelText: 'Boss Soul Shuffle',
            optionName: Permalink.OPTIONS.BOSS_SOUL_SHUFFLE,
          }),
          this.toggleInput({
            labelText: 'Skip Boss Rematches',
            optionName: Permalink.OPTIONS.SKIP_REMATCH_BOSSES,
          }),
          this.toggleInput({
            labelText: 'All Magic Meters Are Double',
            optionName: Permalink.OPTIONS.ALWAYS_DOUBLE_MAGIC,
          }),
          this.toggleInput({
            labelText: 'Open DRC',
            optionName: Permalink.OPTIONS.OPEN_DRC,
          }),
          this.toggleInput({
            labelText: 'Skip TotG Statues',
            optionName: Permalink.OPTIONS.TOTG_TABLET_FROM_START,
          }),
          this.toggleInput({
            labelText: 'Sunlight Arrows',
            optionName: Permalink.OPTIONS.SUNLIGHT_ARROWS,
          }),
          this.toggleInput({
            labelText: 'Randomize Charts',
            optionName: Permalink.OPTIONS.RANDOMIZE_CHARTS,
          }),
        ]}
      />
    );
  }

  launchNewTracker() {
    const encodedPermalink = this.encodedPermalink();

    Launcher.openTrackerWindow(`/new/${encodedPermalink}`);
  }

  loadFromSave() {
    const encodedPermalink = this.encodedPermalink();

    Launcher.openTrackerWindow(`/load/${encodedPermalink}`);
  }

  encodedPermalink() {
    const { permalink } = this.state;

    return encodeURIComponent(permalink);
  }

  async loadFromFile() {
    await Storage.loadFileAndStore();

    this.loadFromSave();
  }

  launchButtonContainer() {
    const { excludedLocationsError } = this.state;

    return (
      <div className="launcher-button-container">
        <button
          className="launcher-button"
          type="button"
          // Don't start a tracker without the exclusions that the user tried to add
          disabled={!_.isNil(excludedLocationsError)}
          onClick={this.launchNewTracker}
        >
          Launch New Tracker
        </button>
        <button
          className="launcher-button"
          type="button"
          onClick={this.loadFromSave}
        >
          Load From Autosave
        </button>
        <button
          className="launcher-button"
          type="button"
          onClick={this.loadFromFile}
        >
          Load From File
        </button>
      </div>
    );
  }

  render() {
    const { isLoading } = this.state;

    let content;

    if (isLoading) {
      content = (
        <div className="loading-spinner">
          <Oval color="white" secondaryColor="gray" />
        </div>
      );
    } else {
      content = (
        <div className="launcher-container">
          <div className="header">
            <img
              src={HEADER_IMAGE}
              alt="The Legend of Zelda: The Wind Waker Randomizer Tracker"
              draggable={false}
            />
          </div>
          <div className="settings">
            {Launcher.introductionContainer()}
            {this.progressItemLocationsTable()}
            {this.entranceRandomizerOptionsTable()}
            {this.additionalOptionsTable()}
            {this.excludedLocationsContainer()}
            {this.launchButtonContainer()}
          </div>
          <div className="attribution">
            <span>{ATTRIBUTION}</span>
            <a href={`https://github.com/sizival/tww-rando-tracker/commit/${COMMIT_HASH}`} target="_blank" rel="noreferrer">
              Version:
              {' '}
              {COMMIT_HASH}
              {' '}
              (
              {BUILD_DATE}
              )
            </a>
          </div>
        </div>
      );
    }
    return (
      <div className="full-container">
        {content}
        <ToastContainer />
      </div>
    );
  }
}
