import os
import unittest
from unittest.mock import patch
from runner import research


class ResearchTests(unittest.TestCase):
    @patch.dict(os.environ,OPENAI_API_KEY="test-only")
    @patch("runner.api")
    def test_source_modes_and_returned_citations(self, api):
        content={"type":"output_text","text":'{"title":"Pilot","script":[{"speaker":"Kit","text":"Hi"}]}',
                 "annotations":[{"type":"url_citation","title":"Bank primer","url":"https://example.org/primer"}]}
        api.return_value={"status":"completed","output":[{"type":"message","content":[content]}]}
        self.assertEqual(research({"sourceMode":"web"})["sources"][0]["title"],"Bank primer")
        self.assertEqual(api.call_args.args[1]["tools"],[{"type":"web_search"}])
        research({"sourceMode":"supplied","materials":"A source"})
        self.assertNotIn("tools",api.call_args.args[1])
        content["annotations"]=[]
        with self.assertRaisesRegex(RuntimeError,"no verifiable source"):
            research({"sourceMode":"web"})
