import asyncio
import base64
import json
from pathlib import Path
import subprocess
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch, AsyncMock

import render


class RenderTests(unittest.TestCase):
    def test_paid_takes_are_reused_and_preview_is_bounded(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            turns = [{"speaker": name, "text": "Turn " + str(i)} for i, name in enumerate(("Kit","Alex","Kit"))]
            tone = subprocess.check_output(["ffmpeg", "-v", "error", "-f", "lavfi", "-i",
                       "sine=frequency=400:duration=0.65", "-ar","44100","-f","mp3","-"])
            reply = SimpleNamespace(isError=False, content=[SimpleNamespace(type="resource", resource=SimpleNamespace(blob=base64.b64encode(tone)))])
            calls = []

            class StubSession:
                async def __aenter__(self): return self
                async def __aexit__(self,*args): pass
                async def initialize(self): pass
                async def call_tool(self,tool,params):
                    self.assert_tool(tool)
                    calls.append(params["text"])
                    return reply
                def assert_tool(self,tool): assert tool == "text_to_speech"

            class StubTransport:
                async def __aenter__(self): return None,None
                async def __aexit__(self,*args): pass

            def run(full=False):
                return asyncio.run(render.render(turns,render.VOICES,root/"cache",root/"audio.mp3",full,timing_path=root/"timing.json"))
            with patch.object(render,"PREVIEW_SECONDS",1), patch.object(render,"stdio_client",return_value=StubTransport()), patch.object(render,"ClientSession",return_value=StubSession()):
                with self.assertRaisesRegex(RuntimeError,"Restore"):
                    run(True)
                self.assertAlmostEqual(run(),1,delta=.06)
                self.assertEqual(calls,["Turn 0","Turn 1"])
                timing=json.loads((root/"timing.json").read_text())
                self.assertEqual(timing["words"],4)
                self.assertGreater(timing["milliseconds"],1000)
                run()
                self.assertEqual(len(calls),2)
                self.assertGreater(run(True),1.8)
                self.assertEqual(calls,["Turn 0","Turn 1","Turn 2"])
                run(True)
                self.assertEqual(len(calls),3)

    def test_uncertain_take_is_never_resubmitted(self):
        with tempfile.TemporaryDirectory() as d:
            client=AsyncMock()
            client.call_tool.side_effect=TimeoutError()
            get_session=AsyncMock(return_value=client)
            args=(get_session,Path(d),"A turn","voice")
            with self.assertRaises(TimeoutError): asyncio.run(render.take(*args))
            with self.assertRaisesRegex(RuntimeError,"uncertain"): asyncio.run(render.take(*args))
            self.assertEqual(client.call_tool.await_count,1)
